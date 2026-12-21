import type { MetadataRoute } from 'next'
import { getSitemap } from '@/lib/api/content'
import { TRANSPARENCY_SECTION_LINKS } from '@/lib/navigation'
import { absoluteUrl } from '@/lib/seo/metadata'

export const dynamic = 'force-dynamic'

const staticRoutes = [
  '/',
  '/institucional',
  '/institucional/quienes-somos',
  '/institucional/mision-vision',
  '/institucional/objetivos',
  '/institucional/mipg',
  '/institucional/directorio',
  '/galeria',
  '/galeria/fotografias',
  '/transparencia',
  '/normatividad',
  '/normatividad/proyectos',
  '/contratacion',
  '/planes-y-proyectos',
  '/planes-y-proyectos/planes',
  '/planes-y-proyectos/informes',
  '/planes-y-proyectos/proyectos',
  '/presupuesto',
  '/datos-abiertos',
  '/noticias',
  '/eventos',
  '/atencion-y-servicios',
  '/atencion-y-servicios/canales',
  '/atencion-y-servicios/citas',
  '/atencion-y-servicios/preguntas-frecuentes',
  '/atencion-y-servicios/portafolio',
  '/atencion-y-servicios/tramites',
  '/participa',
  '/participa/rendicion-de-cuentas',
  '/participa/mecanismos',
  '/participa/consultas-foros',
  '/participa/informes',
  '/pqrsd',
  '/pqrsd/consulta',
  '/politicas/terminos',
  '/politicas/privacidad',
  '/politicas/derechos-de-autor',
  '/politicas/accesibilidad',
  '/mapa-del-sitio',
]

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = await getSitemap().catch(() => [])
  const seen = new Set<string>()
  const result: MetadataRoute.Sitemap = []

  for (const path of [...staticRoutes, ...TRANSPARENCY_SECTION_LINKS.map((item) => item.href)]) {
    if (seen.has(path)) continue
    seen.add(path)
    result.push({ url: absoluteUrl(path) })
  }

  for (const entry of entries) {
    if (seen.has(entry.loc)) continue
    seen.add(entry.loc)
    result.push({
      url: absoluteUrl(entry.loc),
      ...(entry.lastmod === null ? {} : { lastModified: new Date(entry.lastmod) }),
    })
  }

  return result
}
