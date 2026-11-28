/**
 * Validações específicas do editor de currículo.
 *
 * Mantidas puras para serem usadas em computeds e testadas isoladamente.
 */
import { t } from '@/i18n'
import { isValidEmail } from '@/lib/validation'
import { githubUserFromProfile, isValidGitHubUsername } from './githubImport'
import type { ResumePersonal } from './types'

export interface PersonalErrors {
  fullName?: string
  email?: string
  phone?: string
  github?: string
}

export function validatePersonal(personal: ResumePersonal): PersonalErrors {
  const errors: PersonalErrors = {}

  if (!personal.fullName.trim()) {
    errors.fullName = t('editor.personal.errors.fullName')
  }

  if (personal.email.trim() && !isValidEmail(personal.email.trim())) {
    errors.email = t('editor.personal.errors.email')
  }

  if (personal.phone.trim() && personal.phone.trim().length < 8) {
    errors.phone = t('editor.personal.errors.phone')
  }

  const githubUser = githubUserFromProfile(personal.github)
  if (githubUser && !isValidGitHubUsername(githubUser)) {
    errors.github = t('editor.personal.errors.github')
  }

  return errors
}
