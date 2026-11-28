<script setup lang="ts">
import { reactive, ref } from 'vue'
import { LockKeyhole, Mail } from '@lucide/vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'

import AuthLayout from '@/components/auth/AuthLayout.vue'
import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import PasswordInput from '@/components/ui/PasswordInput.vue'
import { useResendCooldown } from '@/composables/useResendCooldown'
import { resendVerification } from '@/lib/api/auth'
import { ApiError, getUserFacingMessage, rateLimitMessage } from '@/lib/api/client'
import { isInternalPath } from '@/lib/redirect'
import { hasErrors, normalizeEmailInput, validateLogin } from '@/lib/validation'
import { useAuthStore } from '@/stores/auth'
import { t } from '@/i18n'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({
  email: '',
  password: '',
})

const errors = reactive<{ email?: string; password?: string }>({})
const serverError = ref<string | null>(null)

/** E-mail autenticado mas ainda não confirmado (403 email_not_verified). */
const unverifiedEmail = ref<string | null>(null)
const resending = ref(false)
const resendFeedback = ref<{ variant: 'success' | 'error'; message: string } | null>(null)
const { remaining, canResend, start } = useResendCooldown(60)

function clearFieldError(field: 'email' | 'password') {
  errors[field] = undefined
  serverError.value = null
}

function validateField(field: 'email' | 'password') {
  const result = validateLogin(form.email, form.password)
  errors[field] = result[field]
}

async function onResendVerification() {
  if (!unverifiedEmail.value || resending.value || !canResend.value) return

  resending.value = true
  resendFeedback.value = null

  try {
    await resendVerification(unverifiedEmail.value)
    resendFeedback.value = {
      variant: 'success',
      message: t('auth.login.resendSuccess'),
    }
    start()
  } catch (error) {
    resendFeedback.value = {
      variant: 'error',
      message:
        error instanceof ApiError && error.code === 'rate_limited'
          ? rateLimitMessage(error)
          : getUserFacingMessage(error, t('auth.login.resendError')),
    }
  } finally {
    resending.value = false
  }
}

async function onSubmit() {
  // Previne envios duplicados enquanto uma tentativa está em andamento.
  if (auth.loading) return

  Object.assign(errors, validateLogin(form.email, form.password))
  serverError.value = null
  unverifiedEmail.value = null
  resendFeedback.value = null

  if (hasErrors(errors)) return

  try {
    await auth.login({ email: normalizeEmailInput(form.email), password: form.password })

    const redirect = route.query.redirect
    await router.push(isInternalPath(redirect) ? redirect : { name: 'workspace' })
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.code === 'invalid_credentials' || error.status === 401) {
        serverError.value = t('auth.login.invalidCredentials')
      } else if (error.code === 'email_not_verified') {
        unverifiedEmail.value = normalizeEmailInput(form.email)
      } else if (error.code === 'rate_limited') {
        serverError.value = rateLimitMessage(error)
      } else {
        serverError.value = getUserFacingMessage(error, t('auth.login.error'))
      }
    } else {
      serverError.value = getUserFacingMessage(error, t('auth.login.error'))
    }
  }
}
</script>

<template>
  <AuthLayout :title="$t('auth.login.title')" :description="$t('auth.login.description')">
    <form class="space-y-3" novalidate @submit.prevent="onSubmit">
      <FormAlert v-if="serverError" variant="error" :message="serverError" />

      <div v-if="unverifiedEmail" class="space-y-3">
        <FormAlert variant="error" :message="$t('auth.login.unverified')" />
        <FormAlert
          v-if="resendFeedback"
          :variant="resendFeedback.variant"
          :message="resendFeedback.message"
        />
        <AppButton
          type="button"
          variant="outline"
          block
          :loading="resending"
          :disabled="!canResend"
          @click="onResendVerification"
        >
          <template v-if="resending">{{ $t('common.sending') }}</template>
          <template v-else-if="!canResend">{{
            $t('common.resendIn', { seconds: remaining })
          }}</template>
          <template v-else>{{ $t('auth.login.resendButton') }}</template>
        </AppButton>
      </div>

      <AppInput
        v-model="form.email"
        :label="$t('common.fields.email')"
        hide-label
        type="email"
        autocomplete="email"
        :placeholder="$t('common.fields.email')"
        maxlength="254"
        :error="errors.email"
        :disabled="auth.loading"
        required
        @input="clearFieldError('email')"
        @blur="validateField('email')"
      >
        <template #leading>
          <Mail class="size-4" aria-hidden="true" />
        </template>
      </AppInput>

      <PasswordInput
        v-model="form.password"
        :label="$t('common.fields.password')"
        hide-label
        autocomplete="current-password"
        :placeholder="$t('common.fields.password')"
        maxlength="256"
        :error="errors.password"
        :disabled="auth.loading"
        required
        @input="clearFieldError('password')"
        @blur="validateField('password')"
      >
        <template #leading>
          <LockKeyhole class="size-4" aria-hidden="true" />
        </template>
      </PasswordInput>

      <div class="flex justify-end">
        <RouterLink
          :to="{ name: 'forgot-password' }"
          class="text-xs text-text-secondary transition-colors duration-150 hover:text-text-primary motion-reduce:transition-none"
        >
          {{ $t('auth.login.forgot') }}
        </RouterLink>
      </div>

      <AppButton type="submit" size="lg" block class="mt-2" :loading="auth.loading">
        {{ auth.loading ? $t('auth.login.submitting') : $t('auth.login.submit') }}
      </AppButton>
    </form>

    <template #footer>
      {{ $t('auth.login.noAccount') }}
      <RouterLink
        :to="{ name: 'register' }"
        class="font-medium text-text-primary underline decoration-border-strong decoration-1 underline-offset-4 transition-colors duration-150 hover:decoration-text-primary motion-reduce:transition-none"
      >
        {{ $t('auth.login.createAccount') }}
      </RouterLink>
    </template>
  </AuthLayout>
</template>
