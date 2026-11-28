<script setup lang="ts">
/** Comportamento do editor. Cada alternância é salva na hora. */
import { useToast } from '@/composables/useToast'
import AppSwitch from '@/components/ui/AppSwitch.vue'
import type { EditorSettings } from '@/lib/api/settings'
import { useSettingsStore } from '@/stores/settings'

import SettingsSection from './SettingsSection.vue'

const settings = useSettingsStore()
const { notify } = useToast()

async function toggle(key: 'autosave' | 'warn_unsaved_changes' | 'open_last_step', value: boolean) {
  const patch: Partial<EditorSettings> = { [key]: value }
  // Ao desligar "abrir na última etapa", a etapa guardada deixa de valer.
  if (key === 'open_last_step' && !value) patch.last_step = null
  const result = await settings.update({ editor: patch })
  if (!result.ok) notify(result.error, 'error')
}
</script>

<template>
  <SettingsSection
    id="editor"
    :title="$t('settings.editor.title')"
    :description="$t('settings.editor.description')"
  >
    <div class="-my-3 divide-y divide-border">
      <AppSwitch
        :model-value="settings.editor.autosave"
        :label="$t('settings.editor.autosave')"
        :description="$t('settings.editor.autosaveHint')"
        @update:model-value="toggle('autosave', $event)"
      />
      <AppSwitch
        :model-value="settings.editor.warn_unsaved_changes"
        :label="$t('settings.editor.warn')"
        :description="$t('settings.editor.warnHint')"
        @update:model-value="toggle('warn_unsaved_changes', $event)"
      />
      <AppSwitch
        :model-value="settings.editor.open_last_step"
        :label="$t('settings.editor.lastStep')"
        :description="$t('settings.editor.lastStepHint')"
        @update:model-value="toggle('open_last_step', $event)"
      />
    </div>
  </SettingsSection>
</template>
