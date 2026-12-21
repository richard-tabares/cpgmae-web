export const PAGE_SECTIONS = [
  'institucional',
  'transparencia',
  'atencion-y-servicios',
  'participa',
  'planes-y-proyectos',
  'datos-abiertos',
  'politicas',
  'otra',
] as const

export type PageSection = (typeof PAGE_SECTIONS)[number]

export const PAGE_SECTION_LABELS: Record<PageSection, string> = {
  institucional: 'Institucional',
  transparencia: 'Transparencia',
  'atencion-y-servicios': 'Atención y Servicios',
  participa: 'Participa',
  'planes-y-proyectos': 'Planes y Proyectos',
  'datos-abiertos': 'Datos abiertos',
  politicas: 'Políticas',
  otra: 'Otra',
}

export const PAGE_SECTION_DEFINITIONS = PAGE_SECTIONS.map((value) => ({
  value,
  label: PAGE_SECTION_LABELS[value],
}))

export const RESERVED_PAGE_SEGMENTS: Record<PageSection, readonly string[]> = {
  institucional: [
    'directorio',
    'estructura-organica',
    'mipg',
    'mision-vision',
    'objetivos',
    'quienes-somos',
  ],
  transparencia: [
    'info-entidad',
    'normatividad',
    'contratacion',
    'planeacion',
    'tramites',
    'participa',
    'datos-abiertos',
    'grupos-interes',
    'obligacion-reporte',
    'tributaria',
  ],
  'atencion-y-servicios': [
    'canales',
    'citas',
    'portafolio',
    'preguntas-frecuentes',
    'tramites',
  ],
  participa: ['consultas-foros', 'informes', 'mecanismos', 'rendicion-de-cuentas'],
  'planes-y-proyectos': ['informes', 'planes', 'proyectos'],
  'datos-abiertos': [],
  politicas: ['accesibilidad', 'derechos-de-autor', 'privacidad', 'terminos'],
  otra: [],
}

export const PUBLIC_STATIC_ROUTES = [
  '/',
  '/atencion-y-servicios',
  '/atencion-y-servicios/canales',
  '/atencion-y-servicios/citas',
  '/atencion-y-servicios/portafolio',
  '/atencion-y-servicios/preguntas-frecuentes',
  '/atencion-y-servicios/tramites',
  '/buscar',
  '/contratacion',
  '/datos-abiertos',
  '/eventos',
  '/galeria',
  '/galeria/fotografias',
  '/institucional',
  '/institucional/directorio',
  '/institucional/estructura-organica',
  '/institucional/mipg',
  '/institucional/mision-vision',
  '/institucional/objetivos',
  '/institucional/quienes-somos',
  '/mapa-del-sitio',
  '/normatividad',
  '/normatividad/proyectos',
  '/noticias',
  '/participa',
  '/participa/consultas-foros',
  '/participa/informes',
  '/participa/mecanismos',
  '/participa/rendicion-de-cuentas',
  '/planes-y-proyectos',
  '/planes-y-proyectos/informes',
  '/planes-y-proyectos/planes',
  '/planes-y-proyectos/proyectos',
  '/politicas/accesibilidad',
  '/politicas/derechos-de-autor',
  '/politicas/privacidad',
  '/politicas/terminos',
  '/pqrsd',
  '/pqrsd/consulta',
  '/presupuesto',
  '/transparencia',
  '/transparencia/info-entidad',
  '/transparencia/normatividad',
  '/transparencia/contratacion',
  '/transparencia/planeacion',
  '/transparencia/tramites',
  '/transparencia/participa',
  '/transparencia/datos-abiertos',
  '/transparencia/grupos-interes',
  '/transparencia/obligacion-reporte',
  '/transparencia/tributaria',
] as const

const PUBLIC_STATIC_ROUTE_SET = new Set<string>(PUBLIC_STATIC_ROUTES)

export function isReservedPageSlug(section: PageSection, slug: string): boolean {
  return RESERVED_PAGE_SEGMENTS[section].includes(slug)
}

export function isKnownPublicRoute(path: string): boolean {
  return PUBLIC_STATIC_ROUTE_SET.has(path)
}
