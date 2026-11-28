<script setup lang="ts">
import { ref, watch } from 'vue'

import AppButton from '@/components/ui/AppButton.vue'
import AppInput from '@/components/ui/AppInput.vue'
import AppModal from '@/components/ui/AppModal.vue'
import { t } from '@/i18n'

const props = withDefaults(
  defineProps<{
    open: boolean
    mode: 'create' | 'rename'
    initialName?: string
    /** Requisição em andamento: desabilita o envio. */
    submitting?: boolean
  }>(),
  {
    initialName: '',
    submitting: false,
  },
)

const emit = defineEmits<{
  close: []
  submit: [name: string]
}>()

const name = ref('')
const error = ref<string | undefined>()

watch(
  () => props.open,
  (open) => {
    if (!open) return
    name.value = props.initialName
    error.value = undefined
  },
)

function onSubmit() {
  const trimmed = name.value.trim()

  if (!trimmed) {
    error.value = t('workspace.versionDialog.nameRequired')
    return
  }

  if (trimmed.length > 60) {
    error.value = t('workspace.versionDialog.nameMax')
    return
  }

  error.value = undefined
  emit('submit', trimmed)
}
</script>

<template>
  <AppModal
    :open="open"
    :title="
      mode === 'create'
        ? $t('workspace.versionDialog.createTitle')
        : $t('workspace.versionDialog.renameTitle')
    "
    :description="
      mode === 'create'
        ? $t('workspace.versionDialog.createDescription')
        : $t('workspace.versionDialog.renameDescription')
    "
    :close-label="$t('workspace.versionDialog.closeLabel')"
    @close="emit('close')"
  >
    <form class="space-y-5" novalidate @submit.prevent="onSubmit">
      <AppInput
        v-model="name"
        :label="$t('workspace.versionDialog.nameLabel')"
        :placeholder="$t('workspace.versionDialog.namePlaceholder')"
        :error="error"
        maxlength="60"
        required
      />

      <div class="flex justify-end gap-2">
        <AppButton variant="ghost" @click="emit('close')">{{ $t('common.cancel') }}</AppButton>
        <AppButton type="submit" :loading="submitting">
          {{
            mode === 'create'
              ? $t('workspace.versionDialog.createSubmit')
              : $t('workspace.versionDialog.renameSubmit')
          }}
        </AppButton>
      </div>
    </form>
  </AppModal>
</template>
