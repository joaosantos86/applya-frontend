/**
 * Validações de formulários de autenticação.
 *
 * Funções puras, sem dependências, usadas pelas views e testáveis isoladamente.
 * As regras espelham a validação REAL do backend (internal/auth/validation.go):
 * nome obrigatório (máx. 100), e-mail válido (máx. 254, normalizado para
 * minúsculas) e senha de 8 a 256 caracteres — sem exigência de maiúscula,
 * minúscula ou número.
 */

import { t } from '@/i18n'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 256
export const NAME_MIN_LENGTH = 2
export const NAME_MAX_LENGTH = 100
export const EMAIL_MAX_LENGTH = 254

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidEmail(value: string): boolean {
  return value.length <= EMAIL_MAX_LENGTH && EMAIL_REGEX.test(value)
}

export function isNonEmpty(value: string): boolean {
  return value.trim().length > 0
}

/**
 * Normaliza um e-mail como o backend faz (internal/auth/validation.go):
 * remove espaços e converte para minúsculas. Enviar já normalizado evita
 * contas duplicadas e mensagens de validação do servidor.
 */
export function normalizeEmailInput(value: string): string {
  return value.trim().toLowerCase()
}

/** Estado de cada requisito da senha, para o indicador visual. */
export interface PasswordChecks {
  length: boolean
  maxLength: boolean
}

export function passwordChecks(value: string): PasswordChecks {
  return {
    length: value.length >= PASSWORD_MIN_LENGTH,
    maxLength: value.length <= PASSWORD_MAX_LENGTH,
  }
}

export interface LoginFormErrors {
  email?: string
  password?: string
}

export function validateLogin(email: string, password: string): LoginFormErrors {
  const errors: LoginFormErrors = {}

  if (!isNonEmpty(email)) {
    errors.email = t('common.validation.emailRequired')
  } else if (!isValidEmail(email)) {
    errors.email = t('common.validation.emailInvalid')
  }

  if (!isNonEmpty(password)) {
    errors.password = t('common.validation.passwordRequired')
  }

  return errors
}

export interface RegisterFormErrors {
  name?: string
  email?: string
  password?: string
  confirmPassword?: string
}

export function validateRegister(
  name: string,
  email: string,
  password: string,
  confirmPassword: string,
): RegisterFormErrors {
  const errors: RegisterFormErrors = {}

  if (!isNonEmpty(name)) {
    errors.name = t('common.validation.nameRequired')
  } else if (name.trim().length < NAME_MIN_LENGTH) {
    errors.name = t('common.validation.nameMin', { n: NAME_MIN_LENGTH })
  } else if (name.length > NAME_MAX_LENGTH) {
    errors.name = t('common.validation.nameMax', { n: NAME_MAX_LENGTH })
  }

  if (!isNonEmpty(email)) {
    errors.email = t('common.validation.emailRequired')
  } else if (!isValidEmail(email)) {
    errors.email = t('common.validation.emailInvalid')
  }

  if (!isNonEmpty(password)) {
    errors.password = t('common.validation.createPassword')
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = t('common.validation.passwordMin', { n: PASSWORD_MIN_LENGTH })
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    errors.password = t('common.validation.passwordMax', { n: PASSWORD_MAX_LENGTH })
  }

  if (!isNonEmpty(confirmPassword)) {
    errors.confirmPassword = t('common.validation.confirmPassword')
  } else if (confirmPassword !== password) {
    errors.confirmPassword = t('common.validation.passwordsMismatch')
  }

  return errors
}

export interface ResetPasswordFormErrors {
  password?: string
  confirmPassword?: string
}

export function validateResetPassword(
  password: string,
  confirmPassword: string,
): ResetPasswordFormErrors {
  const errors: ResetPasswordFormErrors = {}

  if (!isNonEmpty(password)) {
    errors.password = t('common.validation.createNewPassword')
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = t('common.validation.passwordMin', { n: PASSWORD_MIN_LENGTH })
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    errors.password = t('common.validation.passwordMax', { n: PASSWORD_MAX_LENGTH })
  }

  if (!isNonEmpty(confirmPassword)) {
    errors.confirmPassword = t('common.validation.confirmNewPassword')
  } else if (confirmPassword !== password) {
    errors.confirmPassword = t('common.validation.passwordsMismatch')
  }

  return errors
}

export interface ForgotPasswordFormErrors {
  email?: string
}

export function validateForgotPassword(email: string): ForgotPasswordFormErrors {
  const errors: ForgotPasswordFormErrors = {}

  if (!isNonEmpty(email)) {
    errors.email = t('common.validation.emailRequired')
  } else if (!isValidEmail(email)) {
    errors.email = t('common.validation.emailInvalid')
  }

  return errors
}

/**
 * true quando há pelo menos um erro com valor real.
 *
 * Campos opcionais podem existir no objeto como `undefined` (limpos durante
 * a digitação); eles não contam como erro.
 */
export function hasErrors(errors: object): boolean {
  return Object.values(errors).some((value) => value !== undefined && value !== null)
}

/** true para URLs http(s) bem formadas (vazio é tratado pelo chamador). */
export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export function validateProfileName(name: string): string | undefined {
  if (!isNonEmpty(name)) return t('common.validation.profileNameRequired')
  if (name.trim().length < NAME_MIN_LENGTH) {
    return t('common.validation.nameMin', { n: NAME_MIN_LENGTH })
  }
  if (name.length > NAME_MAX_LENGTH) {
    return t('common.validation.nameMax', { n: NAME_MAX_LENGTH })
  }
  return undefined
}

export function validateProfileEmail(email: string): string | undefined {
  if (!isNonEmpty(email)) return t('common.validation.emailRequired')
  if (!isValidEmail(email)) return t('common.validation.emailInvalid')
  return undefined
}

export interface ChangePasswordErrors {
  currentPassword?: string
  newPassword?: string
  confirmPassword?: string
}

export function validateChangePassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): ChangePasswordErrors {
  const errors: ChangePasswordErrors = {}

  if (!currentPassword) errors.currentPassword = t('common.validation.currentPasswordRequired')

  if (!newPassword) {
    errors.newPassword = t('common.validation.createNewPassword')
  } else if (newPassword.length < PASSWORD_MIN_LENGTH) {
    errors.newPassword = t('common.validation.passwordMin', { n: PASSWORD_MIN_LENGTH })
  } else if (newPassword.length > PASSWORD_MAX_LENGTH) {
    errors.newPassword = t('common.validation.passwordMax', { n: PASSWORD_MAX_LENGTH })
  } else if (newPassword === currentPassword) {
    errors.newPassword = t('common.validation.passwordDifferent')
  }

  if (!confirmPassword) {
    errors.confirmPassword = t('common.validation.confirmNewPassword')
  } else if (confirmPassword !== newPassword) {
    errors.confirmPassword = t('common.validation.passwordsMismatch')
  }

  return errors
}
