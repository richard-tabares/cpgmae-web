export const AUTH_ROUTES = {
  signIn: '/ingresar',
  mfa: '/gestion/seguridad',
  changePassword: '/gestion/cambiar-contrasena',
  panel: '/gestion',
} as const

export type AuthRoute = (typeof AUTH_ROUTES)[keyof typeof AUTH_ROUTES]
