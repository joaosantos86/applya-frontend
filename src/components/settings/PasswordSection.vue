<script setup lang="ts">
/**
 * Troca de senha com a conta logada. O backend encerra as OUTRAS sessões e
 * mantém a atual.
 */
import { reactive, ref } from 'vue'

import AppButton from '@/components/ui/AppButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import PasswordInput from '@/components/ui/PasswordInput.vue'
import { useToast } from '@/composables/useToast'
import { changePassword } from '@/lib/api/auth'
import { ApiError, getUserFacingMessage, rateLimitMessage } from '@/lib/api/client'
import { PASSWORD_MAX_LENGTH, hasErrors, validateChangePassword } from '@/lib/validation'
import type { ChangePasswordErrors } from '@/lib/validation'

import SettingsSection from './SettingsSection.vue'
import { t } from '@/i18n'

const { notify } = useToast()

const form = reactive({ current: '', next: '', confirm: '' })
const errors = reactive<ChangePasswordErrors>({})
const formError = ref<string | null>(null)
const saving = ref(false)

async function onSubmit(): Promise<void> {
  if (saving.value) return
  formError.value = null
  Object.assign(errors, {
    currentPassword: undefined,
    newPassword: undefined,
    confirmPassword: undefined,
    ...validateChangePassword(form.current, form.next, form.confirm),
  })
  if (hasErrors(errors)) return

  saving.value = true
  try {
    await changePassword(form.current, form.next)
    form.current = ''
    form.next = ''
    form.confirm = ''
    notify(t('settings.password.changed'))
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) {
      formError.value = rateLimitMessage(error)
    } else if (error instanceof ApiError && [400, 403].includes(error.status)) {
      // Senha atual errada ou nova senha recusada pela política do servidor.
      if (/atual|current/i.test(error.message)) errors.currentPassword = error.message
      else formError.value = error.message
    } else {
      formError.value = getUserFacingMessage(error, t('settings.password.error'))
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <SettingsSection
    id="senha"
    :title="$t('settings.password.title')"
    :description="$t('settings.password.description')"
  >
    <form class="space-y-4" novalidate @submit.prevent="onSubmit">
      <FormAlert v-if="formError" variant="error" :message="formError" />

      <PasswordInput
        v-model="form.current"
        :label="$t('common.fields.currentPassword')"
        autocomplete="current-password"
        :error="errors.currentPassword"
        :disabled="saving"
        @input="errors.currentPassword = undefined"
      />
      <PasswordInput
        v-model="form.next"
        :label="$t('common.fields.newPassword')"
        autocomplete="new-password"
        :maxlength="PASSWORD_MAX_LENGTH"
        :hint="$t('settings.password.hint')"
        :error="errors.newPassword"
        :disabled="saving"
        @input="errors.newPassword = undefined"
      />
      <PasswordInput
        v-model="form.confirm"
        :label="$t('common.fields.confirmNewPassword')"
        autocomplete="new-password"
        :error="errors.confirmPassword"
        :disabled="saving"
        @input="errors.confirmPassword = undefined"
      />

      <div class="flex justify-end pt-1">
        <AppButton type="submit" :loading="saving">
          {{ saving ? $t('settings.password.submitting') : $t('settings.password.submit') }}
        </AppButton>
      </div>
    </form>
  </SettingsSection>
</template>
