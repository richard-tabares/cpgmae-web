export type SettingScope = 'public' | 'private'

export type SettingSeed = {
  key: string
  value: unknown
  scope: SettingScope
  description: string
}

export const INITIAL_SETTINGS = [
  {
    key: 'site.name',
    value: 'CPGMAE',
    scope: 'public',
    description: 'Nombre institucional del sitio.',
  },
  {
    key: 'site.contact.email',
    value: '',
    scope: 'public',
    description: 'Correo de contacto institucional.',
  },
  {
    key: 'site.contact.phone',
    value: '',
    scope: 'public',
    description: 'Teléfono de contacto institucional.',
  },
  {
    key: 'site.contact.phoneSecondary',
    value: '',
    scope: 'public',
    description: 'Segundo teléfono o línea de servicio institucional.',
  },
  {
    key: 'site.contact.judicialEmail',
    value: '',
    scope: 'public',
    description: 'Correo de notificaciones judiciales.',
  },
  {
    key: 'site.contact.schedule',
    value: '',
    scope: 'public',
    description: 'Horario de atención al público.',
  },
  {
    key: 'site.contact.corruptionLine',
    value: '',
    scope: 'public',
    description: 'Línea anticorrupción o denuncias.',
  },
  {
    key: 'site.contact.address',
    value: '',
    scope: 'public',
    description: 'Dirección física de atención.',
  },
  {
    key: 'site.social.links',
    value: {
      facebook: '',
      instagram: '',
      linkedin: '',
      youtube: '',
      twitter: '',
    },
    scope: 'public',
    description: 'Redes sociales oficiales.',
  },
  {
    key: 'site.footer.text',
    value: '',
    scope: 'public',
    description: 'Texto del pie de página.',
  },
  {
    key: 'site.policies.terms',
    value: '',
    scope: 'public',
    description: 'URL de términos y condiciones.',
  },
  {
    key: 'site.policies.privacy',
    value: '',
    scope: 'public',
    description: 'URL de política de privacidad.',
  },
  {
    key: 'site.policies.copyright',
    value: '',
    scope: 'public',
    description: 'URL de derechos de autor.',
  },
  {
    key: 'site.policies.accessibility',
    value: '',
    scope: 'public',
    description: 'URL de política de accesibilidad.',
  },
  {
    key: 'site.maintenance.enabled',
    value: false,
    scope: 'private',
    description: 'Activa el modo mantenimiento del portal.',
  },
  {
    key: 'pqrsd.retention_years',
    value: 5,
    scope: 'private',
    description: 'Años de retención de datos personales de PQRSD.',
  },
] as const satisfies readonly SettingSeed[]
