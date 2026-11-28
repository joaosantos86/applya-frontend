/**
 * Internacionalização da interface (pt-BR e en).
 *
 * - O idioma vem do `localStorage` (escolha do usuário) ou, na primeira visita,
 *   do idioma do navegador (qualquer `en*` → inglês; o resto → português).
 * - `t` pode ser usado fora de componentes (stores, validações); dentro de
 *   templates use `$t`. Ambos reagem à troca de idioma.
 * - Textos vindos do backend (mensagens de erro) ficam em português; em inglês
 *   o front traduz pelo `code` do erro quando houver tradução em `apiErrors`.
 * - A chave `LOCALE_STORAGE_KEY` é usada por `useLocale.ts`.
 */
import { createI18n } from 'vue-i18n'

import { auth } from './messages/auth'
import { common } from './messages/common'
import { editor } from './messages/editor'
import { settings } from './messages/settings'
import { workspace } from './messages/workspace'

export type AppLocale = 'pt-BR' | 'en'

export const LOCALES: { value: AppLocale; label: string }[] = [
  { value: 'pt-BR', label: 'Português (Brasil)' },
  { value: 'en', label: 'English' },
]

export const LOCALE_STORAGE_KEY = 'applya-locale'

export function isAppLocale(value: unknown): value is AppLocale {
  return value === 'pt-BR' || value === 'en'
}

function detectLocale(): AppLocale {
  try {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY)
    if (isAppLocale(stored)) return stored
  } catch {
    // Armazenamento bloqueado: segue para a detecção pelo navegador.
  }
  if (typeof navigator === 'undefined') return 'pt-BR'
  const first = navigator.languages?.[0] ?? navigator.language ?? ''
  return first.toLowerCase().startsWith('en') ? 'en' : 'pt-BR'
}

function merge(locale: AppLocale) {
  return {
    common: common[locale],
    auth: auth[locale],
    workspace: workspace[locale],
    editor: editor[locale],
    settings: settings[locale],
  }
}

export const i18n = createI18n({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: 'pt-BR',
  messages: { 'pt-BR': merge('pt-BR'), en: merge('en') },
})

if (typeof document !== 'undefined') document.documentElement.lang = i18n.global.locale.value

export const t = i18n.global.t
export const te = i18n.global.te

export function currentLocale(): AppLocale {
  return i18n.global.locale.value as AppLocale
}
