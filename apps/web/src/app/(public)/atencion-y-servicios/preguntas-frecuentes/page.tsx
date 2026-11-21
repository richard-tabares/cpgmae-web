import type { Metadata } from 'next'
import type { Faq } from '@cpgmae/contracts/content'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { Accordion } from '@/components/content/accordion'
import { PageHeader } from '@/components/content/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { getFaqs } from '@/lib/api/content'
import { buildMetadata } from '@/lib/seo/metadata'

export const metadata: Metadata = buildMetadata({
  title: 'Preguntas frecuentes',
  path: '/atencion-y-servicios/preguntas-frecuentes',
})

export default async function FaqsPage() {
  const result = await getFaqs({ pageSize: 100 }).catch(() => null)
  const faqs = (result?.data ?? []) as Faq[]
  const grouped = new Map<string, Faq[]>()
  for (const faq of faqs) {
    grouped.set(faq.category, [...(grouped.get(faq.category) ?? []), faq])
  }

  return (
    <div className="flex max-w-measure flex-col gap-6">
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Atención y Servicios', href: '/atencion-y-servicios' }, { label: 'Preguntas frecuentes' }]} />
      <PageHeader title="Preguntas frecuentes" description="Respuestas a las consultas más comunes." />
      {faqs.length === 0 ? (
        <EmptyState title="Aún no hay preguntas frecuentes publicadas" />
      ) : (
        [...grouped.entries()].map(([category, items]) => (
          <section key={category} aria-labelledby={`faq-${category}`} className="flex flex-col gap-3">
            <h2 id={`faq-${category}`} className="font-heading text-h2 font-bold text-foreground">{category}</h2>
            <Accordion
              items={items.map((faq) => ({
                id: faq.id,
                title: faq.question,
                content: <div dangerouslySetInnerHTML={{ __html: faq.answerHtml }} />,
              }))}
            />
          </section>
        ))
      )}
    </div>
  )
}
