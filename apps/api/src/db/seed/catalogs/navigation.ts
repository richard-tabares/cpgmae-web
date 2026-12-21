export type NavigationLocation = 'header' | 'footer'

export type NavigationItemSeed = {
  id: string
  key: string
  parentKey: string | null
  label: string
  url: string
  position: number
  visible: boolean
}

export type NavigationMenuSeed = {
  id: string
  name: string
  slug: string
  location: NavigationLocation
  items: NavigationItemSeed[]
}

export type NavigationItemRow = {
  id: string
  menuId: string
  parentId: string | null
  label: string
  linkType: 'internal'
  url: string
  target: '_self'
  position: number
  visible: boolean
}

function seedId(value: number): string {
  return `01900000-0000-7000-8000-${value.toString(16).padStart(12, '0')}`
}

function item(
  id: number,
  key: string,
  parentKey: string | null,
  label: string,
  url: string,
  position: number,
): NavigationItemSeed {
  return { id: seedId(id), key, parentKey, label, url, position, visible: true }
}

const HEADER_ITEMS: NavigationItemSeed[] = [
  item(110, 'inicio', null, 'Inicio', '/', 0),
  item(300, 'institucional', null, 'Institucional', '/institucional', 1),
  item(301, 'planes', null, 'Planes y Proyectos', '/planes-y-proyectos', 2),
  item(111, 'transparencia', null, 'Transparencia', '/transparencia', 3),
  item(302, 'atencion', null, 'Atención y Servicios', '/atencion-y-servicios', 4),
  item(303, 'participa', null, 'Participa', '/participa', 5),
  item(304, 'noticias', null, 'Noticias', '/noticias', 6),
  item(
    310,
    'institucional-quienes',
    'institucional',
    'Quiénes Somos',
    '/institucional/quienes-somos',
    0,
  ),
  item(
    311,
    'institucional-mision',
    'institucional',
    'Misión y Visión',
    '/institucional/mision-vision',
    1,
  ),
  item(
    312,
    'institucional-objetivos',
    'institucional',
    'Objetivos específicos',
    '/institucional/objetivos',
    2,
  ),
  item(
    313,
    'institucional-estructura',
    'institucional',
    'Estructura Orgánica',
    '/institucional/estructura-organica',
    3,
  ),
  item(314, 'institucional-mipg', 'institucional', 'MIPG', '/institucional/mipg', 4),
  item(315, 'institucional-galeria', 'institucional', 'Galería', '/galeria', 5),
  item(
    316,
    'institucional-directorio',
    'institucional',
    'Directorio institucional',
    '/institucional/directorio',
    6,
  ),
  item(320, 'planes-accion', 'planes', 'Planes de Acción', '/planes-y-proyectos/planes', 0),
  item(321, 'planes-presupuesto', 'planes', 'Presupuesto', '/presupuesto', 1),
  item(322, 'planes-informes', 'planes', 'Informes de Gestión', '/planes-y-proyectos/informes', 2),
  item(323, 'planes-proyectos', 'planes', 'Nuestros Proyectos', '/planes-y-proyectos/proyectos', 3),
  item(324, 'planes-datos', 'planes', 'Datos abiertos', '/datos-abiertos', 4),
  item(
    330,
    'transparencia-entidad',
    'transparencia',
    'Información de la entidad',
    '/transparencia/info-entidad',
    0,
  ),
  item(
    331,
    'transparencia-normatividad',
    'transparencia',
    'Normatividad',
    '/transparencia/normatividad',
    1,
  ),
  item(
    332,
    'transparencia-contratacion',
    'transparencia',
    'Contratación',
    '/transparencia/contratacion',
    2,
  ),
  item(
    333,
    'transparencia-planeacion',
    'transparencia',
    'Planeación, Presupuesto e Informes',
    '/transparencia/planeacion',
    3,
  ),
  item(334, 'transparencia-tramites', 'transparencia', 'Trámites', '/transparencia/tramites', 4),
  item(335, 'transparencia-participa', 'transparencia', 'Participa', '/transparencia/participa', 5),
  item(
    336,
    'transparencia-datos',
    'transparencia',
    'Datos abiertos',
    '/transparencia/datos-abiertos',
    6,
  ),
  item(
    337,
    'transparencia-grupos',
    'transparencia',
    'Grupos de interés',
    '/transparencia/grupos-interes',
    7,
  ),
  item(
    338,
    'transparencia-reporte',
    'transparencia',
    'Obligación de reporte',
    '/transparencia/obligacion-reporte',
    8,
  ),
  item(
    339,
    'transparencia-tributaria',
    'transparencia',
    'Información tributaria',
    '/transparencia/tributaria',
    9,
  ),
  item(
    340,
    'atencion-canales',
    'atencion',
    'Canales de atención',
    '/atencion-y-servicios/canales',
    0,
  ),
  item(341, 'atencion-pqrsd', 'atencion', 'PQRSD', '/pqrsd', 1),
  item(342, 'atencion-seguimiento', 'atencion', 'Seguimiento PQRSD', '/pqrsd/consulta', 2),
  item(343, 'atencion-citas', 'atencion', 'Agenda de citas', '/atencion-y-servicios/citas', 3),
  item(
    344,
    'atencion-faq',
    'atencion',
    'Preguntas frecuentes',
    '/atencion-y-servicios/preguntas-frecuentes',
    4,
  ),
  item(
    345,
    'atencion-portafolio',
    'atencion',
    'Portafolio de servicios',
    '/atencion-y-servicios/portafolio',
    5,
  ),
  item(
    346,
    'atencion-tramites',
    'atencion',
    'Trámites y servicios',
    '/atencion-y-servicios/tramites',
    6,
  ),
  item(
    350,
    'participa-rendicion',
    'participa',
    'Rendición de cuentas',
    '/participa/rendicion-de-cuentas',
    0,
  ),
  item(
    351,
    'participa-mecanismos',
    'participa',
    'Mecanismos de participación',
    '/participa/mecanismos',
    1,
  ),
  item(
    352,
    'participa-consultas',
    'participa',
    'Consultas y foros',
    '/participa/consultas-foros',
    2,
  ),
  item(
    353,
    'participa-informes',
    'participa',
    'Informes de participación',
    '/participa/informes',
    3,
  ),
  item(354, 'participa-pqrsd', 'participa', 'PQRSD', '/pqrsd', 4),
]

const FOOTER_ITEMS: NavigationItemSeed[] = [
  item(400, 'footer-inicio', null, 'Inicio', '/', 0),
  item(401, 'footer-institucional', null, 'Institucional', '/institucional', 1),
  item(402, 'footer-planes', null, 'Planes y Proyectos', '/planes-y-proyectos', 2),
  item(403, 'footer-transparencia', null, 'Transparencia', '/transparencia', 3),
  item(404, 'footer-atencion', null, 'Atención y Servicios', '/atencion-y-servicios', 4),
  item(405, 'footer-participa', null, 'Participa', '/participa', 5),
  item(406, 'footer-noticias', null, 'Noticias', '/noticias', 6),
  item(407, 'footer-mapa', null, 'Mapa del sitio', '/mapa-del-sitio', 7),
]

export const NAVIGATION_MENUS: NavigationMenuSeed[] = [
  {
    id: seedId(100),
    name: 'Menú principal',
    slug: 'principal',
    location: 'header',
    items: HEADER_ITEMS,
  },
  {
    id: seedId(101),
    name: 'Menú del pie',
    slug: 'pie',
    location: 'footer',
    items: FOOTER_ITEMS,
  },
]

export function navigationItemsFor(menu: NavigationMenuSeed): NavigationItemRow[] {
  const idsByKey = new Map(menu.items.map((item) => [item.key, item.id]))

  return menu.items.map((item) => {
    const parentId = item.parentKey === null ? null : (idsByKey.get(item.parentKey) ?? null)
    if (item.parentKey !== null && parentId === null) {
      throw new Error(`El menú ${menu.slug} referencia un padre inexistente: ${item.parentKey}`)
    }
    return {
      id: item.id,
      menuId: menu.id,
      parentId,
      label: item.label,
      linkType: 'internal',
      url: item.url,
      target: '_self',
      position: item.position,
      visible: item.visible,
    }
  })
}
