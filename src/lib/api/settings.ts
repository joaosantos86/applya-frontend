/**
 * Integração com as preferências do usuário.
 *
 * | GET   /api/v1/settings | 200 {settings}                     |
 * | PATCH /api/v1/settings | 200 {settings}; 400 validation_error |
 *
 * O PATCH é parcial e por campo (sem `revision`): envie só o que mudou.
 */
import { apiRequest } from './client'

export type ResumeLanguage = 'pt-BR' | 'en'
export type PaperSize = 'A4' | 'Letter'

export interface EditorSettings {
  autosave: boolean
  warn_unsaved_changes: boolean
  open_last_step: boolean
  /** Id da última etapa aberta no editor (ex.: `experience`). */
  last_step: string | null
}

export interface ContactDefaults {
  linkedin: string
  github: string
  website: string
}

export interface ResumeDefaults {
  language: ResumeLanguage
  paper_size: PaperSize
  template: string
  contact: ContactDefaults
  github_username: string
  /** Placeholders: `{nome}`, `{versao}`, `{data}`. */
  pdf_filename_pattern: string
}

export interface UserSettings {
  editor: EditorSettings
  resume_defaults: ResumeDefaults
}

/** Alteração parcial: cada grupo aceita só os campos que mudaram. */
export interface SettingsPatch {
  editor?: Partial<EditorSettings>
  resume_defaults?: Partial<Omit<ResumeDefaults, 'contact'>> & {
    contact?: Partial<ContactDefaults>
  }
}

export const DEFAULT_SETTINGS: UserSettings = {
  editor: {
    autosave: true,
    warn_unsaved_changes: true,
    open_last_step: false,
    last_step: null,
  },
  resume_defaults: {
    language: 'pt-BR',
    paper_size: 'A4',
    template: 'default',
    contact: { linkedin: '', github: '', website: '' },
    github_username: '',
    pdf_filename_pattern: '{nome}-Curriculo',
  },
}

interface SettingsResponse {
  settings: Partial<UserSettings> | null
}

/**
 * Completa a resposta com os defaults: o contrato pode ganhar campos novos e
 * o front nunca deve quebrar por um campo ausente.
 */
export function normalizeSettings(raw: Partial<UserSettings> | null | undefined): UserSettings {
  const editor: Partial<EditorSettings> = raw?.editor ?? {}
  const defaults: Partial<ResumeDefaults> = raw?.resume_defaults ?? {}
  const contact: Partial<ContactDefaults> = defaults.contact ?? {}

  return {
    editor: { ...DEFAULT_SETTINGS.editor, ...editor },
    resume_defaults: {
      ...DEFAULT_SETTINGS.resume_defaults,
      ...defaults,
      contact: { ...DEFAULT_SETTINGS.resume_defaults.contact, ...contact },
    },
  }
}

export async function fetchSettings(): Promise<UserSettings> {
  const { settings } = await apiRequest<SettingsResponse>('/api/v1/settings')
  return normalizeSettings(settings)
}

export async function updateSettings(patch: SettingsPatch): Promise<UserSettings> {
  const { settings } = await apiRequest<SettingsResponse>('/api/v1/settings', {
    method: 'PATCH',
    body: patch,
  })
  return normalizeSettings(settings)
}
