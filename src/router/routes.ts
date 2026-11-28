import type { RouteRecordRaw } from 'vue-router'

/**
 * Rotas da aplicação.
 *
 * Convenções:
 * - `requiresAuth`: só para usuários autenticados (guard redireciona ao login);
 * - `guestOnly`: páginas de login/cadastro, bloqueadas para quem já está
 *   autenticado (guard redireciona ao painel);
 * - `titleKey`: chave i18n do título do documento (`Documento · Applya`).
 *
 * A proteção aqui é apenas UX de navegação; a autorização real é do backend.
 */
export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: { name: 'workspace' },
  },
  {
    path: '/workspace',
    name: 'workspace',
    component: () => import('@/views/WorkspaceView.vue'),
    meta: { requiresAuth: true, titleKey: 'common.routes.workspace' },
  },
  {
    path: '/settings/:section?',
    name: 'settings',
    component: () => import('@/views/SettingsView.vue'),
    meta: { requiresAuth: true, titleKey: 'common.routes.settings' },
  },
  {
    path: '/dashboard',
    redirect: { name: 'workspace' },
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { guestOnly: true, titleKey: 'common.routes.login' },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/auth/RegisterView.vue'),
    meta: { guestOnly: true, titleKey: 'common.routes.register' },
  },
  {
    path: '/verify-email',
    name: 'verify-email',
    component: () => import('@/views/auth/VerifyEmailView.vue'),
    meta: { titleKey: 'common.routes.verifyEmail' },
  },
  {
    path: '/check-email',
    name: 'check-email',
    component: () => import('@/views/auth/CheckEmailView.vue'),
    meta: { titleKey: 'common.routes.checkEmail' },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/views/auth/ForgotPasswordView.vue'),
    meta: { titleKey: 'common.routes.forgotPassword' },
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: () => import('@/views/auth/ResetPasswordView.vue'),
    meta: { titleKey: 'common.routes.resetPassword' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { titleKey: 'common.routes.notFound' },
  },
]
