/**
 * Idioma da interface. A escolha fica no `localStorage` (preferência deste
 * aparelho) e atualiza `<html lang>`.
 */
import { computed } from 'vue'

import { LOCALES, LOCALE_STORAGE_KEY, i18n, isAppLocale } from '@/i18n'
import type { AppLocale } from '@/i18n'

function setLocale(next: AppLocale): void {
  if (!isAppLocale(next)) return
  i18n.global.locale.value = next
  document.documentElement.lang = next
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, next)
  } catch {
    // Sem armazenamento: o idioma vale só nesta sessão.
  }
}

export function useLocale() {
  const locale = computed(() => i18n.global.locale.value as AppLocale)
  return { locale, locales: LOCALES, setLocale }
}
