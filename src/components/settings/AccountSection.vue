<script setup lang="ts">
/**
 * Perfil da conta: nome, e-mail e status de verificação.
 *
 * Trocar o e-mail exige a senha atual; o backend marca o novo endereço como
 * não verificado e envia a confirmação. Mudar só o nome não pede senha.
 */
import { computed, reactive, ref, watch } from 'vue'
import { CircleCheck, MailWarning } from '@lucide/vue'

import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import PasswordInput from '@/components/ui/PasswordInput.vue'
import { useResendCooldown } from '@/composables/useResendCooldown'
import { useToast } from '@/composables/useToast'
import { resendVerification, updateProfile } from '@/lib/api/auth'
import { ApiError, getUserFacingMessage, rateLimitMessage } from '@/lib/api/client'
import {
  hasErrors,
  normalizeEmailInput,
  validateProfileEmail,
  validateProfileName,
} from '@/lib/validation'
import { useAuthStore } from '@/stores/auth'

import SettingsSection from './SettingsSection.vue'
import { t } from '@/i18n'

const auth = useAuthStore()
const { notify } = useToast()

const form = reactive({ name: '', email: '', currentPassword: '' })
const errors = reactive<{ name?: string; email?: string; currentPassword?: string }>({})
const formError = ref<string | null>(null)
const saving = ref(false)

watch(
  () => auth.user,
  (user) => {
    if (!user) return
    form.name = user.name
    form.email = user.email
  },
  { immediate: true },
)

const emailChanged = computed(
  () => !!auth.user && normalizeEmailInput(form.email) !== auth.user.email.toLowerCase(),
)
const nameChanged = computed(() => !!auth.user && form.name.trim() !== auth.user.name)
const dirty = computed(() => emailChanged.value || nameChanged.value)

function clearErrors(): void {
  errors.name = undefined
  errors.email = undefined
  errors.currentPassword = undefined
  formError.value = null
}

function reset(): void {
  if (!auth.user) return
  form.name = auth.user.name
  form.email = auth.user.email
  form.currentPassword = ''
  clearErrors()
}

async function onSubmit(): Promise<void> {
  if (saving.value || !auth.user || !dirty.value) return
  clearErrors()

  errors.name = nameChanged.value ? validateProfileName(form.name) : undefined
  errors.email = emailChanged.value
    ? validateProfileEmail(normalizeEmailInput(form.email))
    : undefined
  if (emailChanged.value && !form.currentPassword) {
    errors.currentPassword = t('settings.account.currentPasswordNeeded')
  }
  if (hasErrors(errors)) return

  saving.value = true
  try {
    const updated = await updateProfile({
      ...(nameChanged.value ? { name: form.name.trim() } : {}),
      ...(emailChanged.value
        ? { email: normalizeEmailInput(form.email), current_password: form.currentPassword }
        : {}),
    })
    const emailWasChanged = emailChanged.value
    auth.setUser(updated)
    form.currentPassword = ''
    notify(emailWasChanged ? t('settings.account.updatedEmail') : t('settings.account.updated'))
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) {
      formError.value = rateLimitMessage(error)
    } else if (error instanceof ApiError && error.status === 409) {
      errors.email = error.message
    } else if (error instanceof ApiError && emailChanged.value && error.status === 403) {
      errors.currentPassword = error.message
    } else if (error instanceof ApiError && error.status === 400 && emailChanged.value) {
      // Senha atual incorreta e e-mail inválido chegam como 400; mostra no
      // campo de senha só quando a mensagem fala dela.
      if (/senha|password/i.test(error.message)) errors.currentPassword = error.message
      else formError.value = error.message
    } else {
      formError.value = getUserFacingMessage(error, t('settings.account.saveError'))
    }
  } finally {
    saving.value = false
  }
}

// --- Verificação de e-mail ---------------------------------------------------

const { remaining, canResend, start } = useResendCooldown(60)
const resending = ref(false)

async function onResend(): Promise<void> {
  if (!auth.user || resending.value || !canResend.value) return
  resending.value = true
  try {
    await resendVerification(auth.user.email)
    notify(t('settings.account.resendSuccess'))
    start()
  } catch (error) {
    notify(
      error instanceof ApiError && error.status === 429
        ? rateLimitMessage(error)
        : getUserFacingMessage(error, t('settings.account.resendError')),
      'error',
    )
  } finally {
    resending.value = false
  }
}
</script>

<template>
  <SettingsSection
    id="conta"
    :title="$t('settings.account.title')"
    :description="$t('settings.account.description')"
  >
    <form class="space-y-4" novalidate @submit.prevent="onSubmit">
      <FormAlert v-if="formError" variant="error" :message="formError" />

      <AppInput
        v-model="form.name"
        :label="$t('common.fields.name')"
        autocomplete="name"
        maxlength="100"
        :error="errors.name"
        :disabled="saving"
        @input="errors.name = undefined"
      />

      <AppInput
        v-model="form.email"
        :label="$t('common.fields.email')"
        type="email"
        autocomplete="email"
        maxlength="254"
        :error="errors.email"
        :disabled="saving"
        @input="errors.email = undefined"
      />

      <!-- Verificação do e-mail atual -->
      <div
        v-if="auth.user"
        class="flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm"
        :class="
          auth.user.email_verified ? 'border-success/30 bg-success/5' : 'border-border bg-subtle'
        "
      >
        <p
          class="flex items-center gap-2"
          :class="auth.user.email_verified ? 'text-success' : 'text-text-secondary'"
        >
          <CircleCheck v-if="auth.user.email_verified" class="size-4 shrink-0" aria-hidden="true" />
          <MailWarning v-else class="size-4 shrink-0" aria-hidden="true" />
          {{
            auth.user.email_verified
              ? $t('settings.account.verified')
              : $t('settings.account.confirmEmail', { email: auth.user.email })
          }}
        </p>
        <AppButton
          v-if="!auth.user.email_verified"
          size="sm"
          variant="outline"
          :loading="resending"
          :disabled="!canResend"
          @click="onResend"
        >
          {{
            canResend
              ? $t('settings.account.resend')
              : $t('common.resendIn', { seconds: remaining })
          }}
        </AppButton>
      </div>

      <PasswordInput
        v-if="emailChanged"
        v-model="form.currentPassword"
        :label="$t('common.fields.currentPassword')"
        autocomplete="current-password"
        :hint="$t('settings.account.currentPasswordHint')"
        :error="errors.currentPassword"
        :disabled="saving"
        @input="errors.currentPassword = undefined"
      />

      <div class="flex justify-end gap-2 pt-1">
        <AppButton v-if="dirty" variant="ghost" :disabled="saving" @click="reset">
          {{ $t('common.discard') }}
        </AppButton>
        <AppButton type="submit" :loading="saving" :disabled="!dirty">
          {{ saving ? $t('common.saving') : $t('settings.account.save') }}
        </AppButton>
      </div>
    </form>
  </SettingsSection>
</template>
