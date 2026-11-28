/**
 * Preferências do usuário, sincronizadas com `GET/PATCH /api/v1/settings`.
 *
 * - `settings` sempre tem valor (começa nos defaults), então a interface nunca
 *   espera a rede para decidir, por exemplo, se o salvamento automático vale.
 * - `update()` aplica a mudança na hora (otimista) e envia só o que mudou. Se
 *   a API recusar, os campos tocados voltam ao valor anterior e o erro é
 *   devolvido para a tela.
 * - Mudanças em sequência rápida são enviadas em ordem, uma por vez.
 */
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { t } from '@/i18n'
import { getUserFacingMessage } from '@/lib/api/client'
import {
  DEFAULT_SETTINGS,
  fetchSettings,
  normalizeSettings,
  updateSettings,
} from '@/lib/api/settings'
import type { SettingsPatch, UserSettings } from '@/lib/api/settings'

export type SettingsStatus = 'idle' | 'loading' | 'ready' | 'error'
export type SettingsResult = { ok: true } | { ok: false; error: string }

/** Aplica o patch parcial sobre as preferências (cópia, sem mutar). */
function applyPatch(current: UserSettings, patch: SettingsPatch): UserSettings {
  return normalizeSettings({
    editor: { ...current.editor, ...patch.editor },
    resume_defaults: {
      ...current.resume_defaults,
      ...patch.resume_defaults,
      contact: { ...current.resume_defaults.contact, ...patch.resume_defaults?.contact },
    },
  })
}

/** Patch que restaura os campos tocados por `patch` para o valor de `previous`. */
function revertPatch(previous: UserSettings, patch: SettingsPatch): SettingsPatch {
  const back: SettingsPatch = {}

  if (patch.editor) {
    const editor: Record<string, unknown> = {}
    for (const key of Object.keys(patch.editor) as (keyof UserSettings['editor'])[]) {
      editor[key] = previous.editor[key]
    }
    back.editor = editor as SettingsPatch['editor']
  }

  if (patch.resume_defaults) {
    const { contact, ...rest } = patch.resume_defaults
    const defaults: Record<string, unknown> = {}
    for (const key of Object.keys(rest) as (keyof UserSettings['resume_defaults'])[]) {
      defaults[key] = previous.resume_defaults[key]
    }
    if (contact) {
      const restored: Record<string, string> = {}
      const keys = Object.keys(contact) as (keyof UserSettings['resume_defaults']['contact'])[]
      for (const key of keys) restored[key] = previous.resume_defaults.contact[key]
      defaults.contact = restored
    }
    back.resume_defaults = defaults as SettingsPatch['resume_defaults']
  }

  return back
}

export const useSettingsStore = defineStore('settings', () => {
  const settings = ref<UserSettings>(normalizeSettings(DEFAULT_SETTINGS))
  const status = ref<SettingsStatus>('idle')

  /** Fila: cada PATCH espera o anterior terminar. */
  let queue: Promise<unknown> = Promise.resolve()
  /** Invalida respostas de antes de um `reset()` (logout/troca de conta). */
  let generation = 0
  let loading: Promise<void> | null = null

  const editor = computed(() => settings.value.editor)
  const resumeDefaults = computed(() => settings.value.resume_defaults)

  function reset(): void {
    generation++
    settings.value = normalizeSettings(DEFAULT_SETTINGS)
    status.value = 'idle'
    loading = null
    queue = Promise.resolve()
  }

  /** Carrega as preferências. Falha mantém os defaults e não bloqueia o app. */
  function load(force = false): Promise<void> {
    if (!force && status.value === 'ready') return Promise.resolve()
    if (loading) return loading

    const current = generation
    status.value = 'loading'
    loading = (async () => {
      try {
        const fetched = await fetchSettings()
        if (current !== generation) return
        settings.value = fetched
        status.value = 'ready'
      } catch {
        if (current !== generation) return
        status.value = 'error'
      } finally {
        if (current === generation) loading = null
      }
    })()
    return loading
  }

  /** Salva uma alteração parcial. A interface já reflete o novo valor. */
  function update(patch: SettingsPatch): Promise<SettingsResult> {
    const current = generation
    const previous = settings.value
    settings.value = applyPatch(previous, patch)

    const run = async (): Promise<SettingsResult> => {
      if (current !== generation) return { ok: true }
      try {
        await updateSettings(patch)
        return { ok: true }
      } catch (error) {
        if (current === generation) {
          settings.value = applyPatch(settings.value, revertPatch(previous, patch))
        }
        return {
          ok: false,
          error: getUserFacingMessage(error, t('settings.saveError')),
        }
      }
    }

    const result = queue.then(run, run)
    queue = result
    return result
  }

  return { settings, status, editor, resumeDefaults, load, update, reset }
})
