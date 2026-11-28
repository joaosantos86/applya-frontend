/**
 * Nome do arquivo ao exportar o PDF, a partir do padrão das preferências.
 *
 * Placeholders: `{nome}` (nome no currículo), `{versao}` (nome da versão; vazio
 * no currículo-base) e `{data}` (AAAA-MM-DD). O resultado é sanitizado: sem
 * acentos, sem separadores de caminho, sem caracteres de controle.
 */
import { t } from '@/i18n'

export const PDF_FILENAME_MAX_LENGTH = 100
export const PDF_FILENAME_PLACEHOLDERS = ['{nome}', '{versao}', '{data}']

const FALLBACK_NAME = 'Curriculo'

function clean(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
}

function formatDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export interface PdfFilenameInput {
  pattern: string
  name: string
  version: string
  now?: Date
}

/** Monta o nome final (já com `.pdf`). */
export function buildPdfFilename({
  pattern,
  name,
  version,
  now = new Date(),
}: PdfFilenameInput): string {
  const filled = pattern
    .replace(/\{nome\}/gi, ` ${name} `)
    .replace(/\{versao\}/gi, ` ${version} `)
    .replace(/\{data\}/gi, ` ${formatDate(now)} `)

  const base = clean(filled)
    .slice(0, PDF_FILENAME_MAX_LENGTH)
    .replace(/[-.]+$/g, '')
  return `${base || FALLBACK_NAME}.pdf`
}

/** Mensagem de erro de validação do padrão, ou `undefined` se estiver ok. */
export function validatePdfFilenamePattern(pattern: string): string | undefined {
  const value = pattern.trim()
  if (!value) return t('settings.resume.filenameErrors.required')
  if (value.length > PDF_FILENAME_MAX_LENGTH) {
    return t('settings.resume.filenameErrors.max', { n: PDF_FILENAME_MAX_LENGTH })
  }
  if (/[\\/]|\.\./.test(value)) return t('settings.resume.filenameErrors.slashes')
  if ([...value].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) {
    return t('settings.resume.filenameErrors.invalidChars')
  }
  if (/\.pdf$/i.test(value)) return t('settings.resume.filenameErrors.extension')
  const unknown = value
    .match(/\{[^}]*\}/g)
    ?.find((token) => !PDF_FILENAME_PLACEHOLDERS.includes(token.toLowerCase()))
  if (unknown) {
    return t('settings.resume.filenameErrors.unknownField', {
      token: unknown,
      nome: '{nome}',
      versao: '{versao}',
      data: '{data}',
    })
  }
  return undefined
}
