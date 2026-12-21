export type NavItem = {
  label: string
  href: string
  children?: NavItem[]
}

export const MAIN_NAVIGATION: NavItem[] = [
  {
    label: 'Institucional',
    href: '/institucional',
    children: [
      { label: 'Quiénes Somos', href: '/institucional/quienes-somos' },
      { label: 'Misión y Visión', href: '/institucional/mision-vision' },
      { label: 'Objetivos específicos', href: '/institucional/objetivos' },
      { label: 'Estructura Orgánica', href: '/institucional/estructura-organica' },
      { label: 'MIPG', href: '/institucional/mipg' },
      { label: 'Galería', href: '/galeria' },
      { label: 'Directorio institucional', href: '/institucional/directorio' },
    ],
  },
  {
    label: 'Planes y Proyectos',
    href: '/planes-y-proyectos',
    children: [
      { label: 'Planes de Acción', href: '/planes-y-proyectos/planes' },
      { label: 'Presupuesto', href: '/presupuesto' },
      { label: 'Informes de Gestión', href: '/planes-y-proyectos/informes' },
      { label: 'Nuestros Proyectos', href: '/planes-y-proyectos/proyectos' },
      { label: 'Datos abiertos', href: '/datos-abiertos' },
    ],
  },
  {
    label: 'Transparencia',
    href: '/transparencia',
    children: [
      { label: 'Información de la entidad', href: '/transparencia/info-entidad' },
      { label: 'Normatividad', href: '/transparencia/normatividad' },
      { label: 'Contratación', href: '/transparencia/contratacion' },
      {
        label: 'Planeación, Presupuesto e Informes',
        href: '/transparencia/planeacion',
      },
      { label: 'Trámites', href: '/transparencia/tramites' },
      { label: 'Participa', href: '/transparencia/participa' },
      { label: 'Datos abiertos', href: '/transparencia/datos-abiertos' },
      { label: 'Grupos de interés', href: '/transparencia/grupos-interes' },
      {
        label: 'Obligación de reporte',
        href: '/transparencia/obligacion-reporte',
      },
      { label: 'Información tributaria', href: '/transparencia/tributaria' },
    ],
  },
  {
    label: 'Atención y Servicios',
    href: '/atencion-y-servicios',
    children: [
      { label: 'Canales de atención', href: '/atencion-y-servicios/canales' },
      { label: 'PQRSD', href: '/pqrsd' },
      { label: 'Seguimiento PQRSD', href: '/pqrsd/consulta' },
      { label: 'Agenda de citas', href: '/atencion-y-servicios/citas' },
      {
        label: 'Preguntas frecuentes',
        href: '/atencion-y-servicios/preguntas-frecuentes',
      },
      { label: 'Portafolio de servicios', href: '/atencion-y-servicios/portafolio' },
      { label: 'Trámites y servicios', href: '/atencion-y-servicios/tramites' },
    ],
  },
  {
    label: 'Participa',
    href: '/participa',
    children: [
      { label: 'Rendición de cuentas', href: '/participa/rendicion-de-cuentas' },
      { label: 'Mecanismos de participación', href: '/participa/mecanismos' },
      { label: 'Consultas y foros', href: '/participa/consultas-foros' },
      { label: 'Informes de participación', href: '/participa/informes' },
      { label: 'PQRSD', href: '/pqrsd' },
    ],
  },
  { label: 'Noticias', href: '/noticias' },
]

export const QUICK_LINKS: NavItem[] = [
  { label: 'Transparencia', href: '/transparencia' },
  { label: 'PQRSD', href: '/pqrsd' },
  { label: 'Datos abiertos', href: '/datos-abiertos' },
  { label: 'Rendición de cuentas', href: '/participa/rendicion-de-cuentas' },
  { label: 'Portafolio de servicios', href: '/atencion-y-servicios/portafolio' },
  { label: 'Canales de atención', href: '/atencion-y-servicios/canales' },
]

export const TRANSPARENCY_SECTION_LINKS: NavItem[] = [
  { label: 'Información de la entidad', href: '/transparencia/info-entidad' },
  { label: 'Normatividad', href: '/transparencia/normatividad' },
  { label: 'Contratación', href: '/transparencia/contratacion' },
  { label: 'Planeación, Presupuesto e Informes', href: '/transparencia/planeacion' },
  { label: 'Trámites', href: '/transparencia/tramites' },
  { label: 'Participa', href: '/transparencia/participa' },
  { label: 'Datos abiertos', href: '/transparencia/datos-abiertos' },
  { label: 'Grupos de interés', href: '/transparencia/grupos-interes' },
  { label: 'Obligación de reporte', href: '/transparencia/obligacion-reporte' },
  { label: 'Información tributaria', href: '/transparencia/tributaria' },
]

export const POLICY_LINKS: NavItem[] = [
  { label: 'Términos y condiciones', href: '/politicas/terminos' },
  { label: 'Privacidad y tratamiento de datos', href: '/politicas/privacidad' },
  { label: 'Derechos de autor', href: '/politicas/derechos-de-autor' },
  { label: 'Accesibilidad', href: '/politicas/accesibilidad' },
]

export const SITE_MAP_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Institucional',
    items: MAIN_NAVIGATION[0]?.children ?? [],
  },
  {
    title: 'Planes y Proyectos',
    items: MAIN_NAVIGATION[1]?.children ?? [],
  },
  {
    title: 'Transparencia',
    items: TRANSPARENCY_SECTION_LINKS,
  },
  {
    title: 'Atención y Servicios',
    items: MAIN_NAVIGATION[3]?.children ?? [],
  },
  {
    title: 'Participa',
    items: MAIN_NAVIGATION[4]?.children ?? [],
  },
  {
    title: 'Noticias y búsqueda',
    items: [
      { label: 'Noticias', href: '/noticias' },
      { label: 'Buscador', href: '/buscar' },
      { label: 'Mapa del sitio', href: '/mapa-del-sitio' },
    ],
  },
  {
    title: 'Políticas',
    items: POLICY_LINKS,
  },
]

export function flattenNav(items: NavItem[]): NavItem[] {
  return items.flatMap((item) => [
    item,
    ...(item.children === undefined ? [] : flattenNav(item.children)),
  ])
}
