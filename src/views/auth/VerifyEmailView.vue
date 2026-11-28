<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { CircleCheck, LoaderCircle, TriangleAlert } from '@lucide/vue'

import AuthLayout from '@/components/auth/AuthLayout.vue'
import AppButton from '@/components/ui/AppButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { verifyEmail } from '@/lib/api/auth'
import { ApiError, getUserFacingMessage, rateLimitMessage } from '@/lib/api/client'
import { isValidEmail, normalizeEmailInput } from '@/lib/validation'
import { t } from '@/i18n'

type Status = 'idle' | 'confirming' | 'success' | 'error'

const route = useRoute()
const router = useRouter()

// O link recebido contém o token; mantenha-o apenas em memória após abrir a página.
const token = ref(typeof route.query.token === 'string' ? route.query.token : null)
onMounted(() => {
  if ('token' in route.query) {
    const query = { ...route.query }
    delete query.token
    void router.replace({ query })
  }
})

const resendLocation = computed(() => {
  const email = typeof route.query.email === 'string' ? normalizeEmailInput(route.query.email) : ''
  return { name: 'check-email', query: isValidEmail(email) ? { email } : {} }
})

const status = ref<Status>('idle')
const errorMessage = ref<string | null>(null)

/**
 * Código do erro da API (null = erro transitório/desconhecido). Determina as
 * ações exibidas no estado de erro:
 * - expired_token/invalid_token → oferecer novo e-mail;
 * - token_used → e-mail já confirmado, ir ao login;
 * - rate_limited → aguardar.
 */
const errorCode = ref<string | null>(null)

const confirming = computed(() => status.value === 'confirming')

async function onConfirm() {
  if (!token.value || confirming.value) return

  status.value = 'confirming'
  errorMessage.value = null
  errorCode.value = null

  try {
    // Consumo explícito do token: nada é enviado sem a ação do usuário,
    // evitando consumo acidental por scanners de link.
    await verifyEmail(token.value)
    token.value = null
    status.value = 'success'
    // Remove o token da URL/histórico: não deve persistir após o uso.
    await router.replace({ query: {} })
  } catch (error) {
    status.value = 'error'
    if (error instanceof ApiError) {
      errorCode.value = error.code
      if (error.code === 'expired_token') {
        errorMessage.value = t('auth.verify.expired')
      } else if (error.code === 'token_used') {
        errorMessage.value = t('auth.verify.used')
      } else if (error.code === 'invalid_token') {
        errorMessage.value = t('auth.verify.invalid')
      } else if (error.code === 'rate_limited') {
        errorMessage.value = rateLimitMessage(error)
      } else {
        errorMessage.value = getUserFacingMessage(error, t('auth.verify.error'))
      }
    } else {
      errorMessage.value = getUserFacingMessage(error, t('auth.verify.error'))
    }
  }
}
</script>

<template>
  <AuthLayout :title="$t('auth.verify.title')" :description="$t('auth.verify.description')">
    <!-- Confirmação concluída (precede os demais estados: após remover o
         token da URL, a view continua exibindo o sucesso) -->
    <div v-if="status === 'success'" class="space-y-5">
      <CircleCheck class="size-8 text-success" aria-hidden="true" />
      <p class="text-sm text-text-secondary">
        {{ $t('auth.verify.success') }}
      </p>
      <RouterLink to="/login" class="block">
        <AppButton block>{{ $t('auth.goToLogin') }}</AppButton>
      </RouterLink>
    </div>

    <!-- Token ausente -->
    <div v-else-if="!token" class="space-y-5">
      <TriangleAlert class="size-8 text-error" aria-hidden="true" />
      <p class="text-sm text-text-secondary">
        {{ $t('auth.verify.missingToken') }}
      </p>
      <div class="space-y-3">
        <RouterLink :to="resendLocation" class="block">
          <AppButton variant="outline" block>{{ $t('auth.verify.requestNew') }}</AppButton>
        </RouterLink>
        <RouterLink to="/login" class="block">
          <AppButton variant="ghost" block>{{ $t('auth.backToLogin') }}</AppButton>
        </RouterLink>
      </div>
    </div>

    <!-- Confirmação em andamento -->
    <div v-else-if="status === 'confirming'" class="space-y-4">
      <LoaderCircle
        class="size-8 animate-spin text-primary motion-reduce:animate-none"
        aria-hidden="true"
      />
      <p class="text-sm text-text-secondary">{{ $t('auth.verify.confirming') }}</p>
    </div>

    <!-- Erro -->
    <div v-else-if="status === 'error'" class="space-y-5">
      <FormAlert variant="error" :message="errorMessage ?? $t('auth.verify.error')" />
      <div class="flex flex-col gap-3">
        <AppButton v-if="errorCode === null" block @click="onConfirm">{{
          $t('common.tryAgain')
        }}</AppButton>
        <RouterLink v-if="errorCode === 'token_used'" to="/login" class="block">
          <AppButton block>{{ $t('auth.goToLogin') }}</AppButton>
        </RouterLink>
        <RouterLink v-else :to="resendLocation" class="block">
          <AppButton variant="outline" block>{{ $t('auth.verify.requestNewFull') }}</AppButton>
        </RouterLink>
      </div>
    </div>

    <!-- Ação explícita para consumir o token -->
    <div v-else class="space-y-5">
      <p class="text-sm text-text-secondary">
        {{ $t('auth.verify.instruction') }}
      </p>
      <AppButton block size="lg" :loading="confirming" @click="onConfirm">
        {{ confirming ? $t('auth.verify.confirmingButton') : $t('auth.verify.confirmButton') }}
      </AppButton>
      <p class="text-sm text-text-secondary">
        <RouterLink
          :to="{ name: 'login' }"
          class="font-medium text-text-primary underline decoration-border-strong decoration-1 underline-offset-4 transition-colors duration-150 hover:decoration-text-primary motion-reduce:transition-none"
        >
          {{ $t('auth.backToLogin') }}
        </RouterLink>
      </p>
    </div>
  </AuthLayout>
</template>
