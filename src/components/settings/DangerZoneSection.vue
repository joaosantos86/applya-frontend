<script setup lang="ts">
/**
 * Exclusão definitiva da conta. Exige a senha e a digitação do e-mail da
 * conta (o mesmo valor é enviado como `confirmation`).
 */
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppModal from '@/components/ui/AppModal.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import PasswordInput from '@/components/ui/PasswordInput.vue'
import { deleteAccount } from '@/lib/api/auth'
import { ApiError, getUserFacingMessage, rateLimitMessage } from '@/lib/api/client'
import { useAuthStore } from '@/stores/auth'
import { useResumesStore } from '@/stores/resumes'
import { useSettingsStore } from '@/stores/settings'

import SettingsSection from './SettingsSection.vue'
import { t } from '@/i18n'

const auth = useAuthStore()
const router = useRouter()

const open = ref(false)
const password = ref('')
const confirmation = ref('')
const passwordError = ref<string>()
const formError = ref<string | null>(null)
const deleting = ref(false)

const email = computed(() => auth.user?.email ?? '')
const confirmed = computed(
  () => !!email.value && confirmation.value.trim().toLowerCase() === email.value.toLowerCase(),
)
const canSubmit = computed(() => confirmed.value && password.value.length > 0 && !deleting.value)

watch(open, (value) => {
  if (value) return
  password.value = ''
  confirmation.value = ''
  passwordError.value = undefined
  formError.value = null
})

async function onDelete(): Promise<void> {
  if (!canSubmit.value) return
  passwordError.value = undefined
  formError.value = null
  deleting.value = true

  try {
    await deleteAccount(password.value, confirmation.value.trim())
  } catch (error) {
    deleting.value = false
    if (error instanceof ApiError && error.status === 429) {
      formError.value = rateLimitMessage(error)
    } else if (error instanceof ApiError && [400, 403].includes(error.status)) {
      if (/senha|password/i.test(error.message)) passwordError.value = error.message
      else formError.value = error.message
    } else {
      formError.value = getUserFacingMessage(error, t('settings.danger.error'))
    }
    return
  }

  // Conta apagada: descarta tudo o que existe localmente e volta ao login.
  auth.clearSession()
  useResumesStore().reset()
  useSettingsStore().reset()
  deleting.value = false
  open.value = false
  await router.replace({ name: 'login' })
}
</script>

<template>
  <SettingsSection
    id="perigo"
    :title="$t('settings.danger.title')"
    :description="$t('settings.danger.description')"
    danger
  >
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div class="min-w-0">
        <p class="text-sm font-medium text-text-primary">{{ $t('settings.danger.deleteTitle') }}</p>
        <p class="mt-0.5 text-xs text-text-secondary">
          {{ $t('settings.danger.deleteHint') }}
        </p>
      </div>
      <button
        type="button"
        class="inline-flex h-9 items-center justify-center rounded-md border border-error/40 px-4 text-sm font-medium text-error transition-colors duration-150 hover:bg-error/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-reduce:transition-none"
        @click="open = true"
      >
        {{ $t('settings.danger.deleteButton') }}
      </button>
    </div>

    <AppModal
      :open="open"
      :title="$t('settings.danger.deleteTitle')"
      :description="$t('settings.danger.modalDescription')"
      @close="!deleting && (open = false)"
    >
      <form class="space-y-4" novalidate @submit.prevent="onDelete">
        <FormAlert v-if="formError" variant="error" :message="formError" />

        <AppInput
          v-model="confirmation"
          :label="$t('settings.danger.confirmLabel')"
          type="email"
          autocomplete="off"
          :placeholder="email"
          :disabled="deleting"
        />

        <PasswordInput
          v-model="password"
          :label="$t('settings.danger.passwordLabel')"
          autocomplete="current-password"
          :error="passwordError"
          :disabled="deleting"
          @input="passwordError = undefined"
        />

        <div class="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <AppButton variant="ghost" :disabled="deleting" @click="open = false">
            {{ $t('common.cancel') }}
          </AppButton>
          <button
            type="submit"
            :disabled="!canSubmit"
            class="inline-flex h-9 items-center justify-center rounded-md bg-error px-4 text-sm font-medium text-on-error shadow-xs transition-colors duration-150 hover:bg-error/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
          >
            {{ deleting ? $t('settings.danger.submitting') : $t('settings.danger.submit') }}
          </button>
        </div>
      </form>
    </AppModal>
  </SettingsSection>
</template>
