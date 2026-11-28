/**
 * Salvamento automático do currículo aberto.
 *
 * - Dispara `AUTOSAVE_DELAY_MS` depois da ÚLTIMA edição (debounce).
 * - Salva na hora quando a aba é escondida (trocar de app/aba no celular).
 * - Só salva quando o status é `dirty`. Em `error` e `conflict` não tenta de
 *   novo sozinho: evita laço de falhas e nunca sobrescreve alterações feitas
 *   em outro dispositivo.
 */
import { onBeforeUnmount, watch } from 'vue'
import { storeToRefs } from 'pinia'

import { useResumesStore } from '@/stores/resumes'
import { useSettingsStore } from '@/stores/settings'

export const AUTOSAVE_DELAY_MS = 2500

export function useAutoSave(): void {
  const resumes = useResumesStore()
  const settings = useSettingsStore()
  const { saveStatus, selectedResume } = storeToRefs(resumes)

  let timer: ReturnType<typeof setTimeout> | null = null

  function cancel(): void {
    if (timer) clearTimeout(timer)
    timer = null
  }

  function enabled(): boolean {
    return settings.editor.autosave && resumes.loadStatus === 'ready'
  }

  function flush(): void {
    cancel()
    if (enabled() && resumes.saveStatus === 'dirty') void resumes.save()
  }

  function schedule(): void {
    cancel()
    if (!enabled() || saveStatus.value !== 'dirty') return
    timer = setTimeout(flush, AUTOSAVE_DELAY_MS)
  }

  // Cada nova edição reinicia a contagem: o rascunho muda e o status segue `dirty`.
  watch([saveStatus, selectedResume, () => settings.editor.autosave], schedule, {
    deep: true,
    flush: 'post',
  })

  function onVisibilityChange(): void {
    if (document.visibilityState === 'hidden') flush()
  }

  document.addEventListener('visibilitychange', onVisibilityChange)
  window.addEventListener('pagehide', flush)

  onBeforeUnmount(() => {
    cancel()
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('pagehide', flush)
  })
}
