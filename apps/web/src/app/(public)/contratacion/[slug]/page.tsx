import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { PageHeader } from '@/components/content/page-header'
import { getContract } from '@/lib/api/content'
import { CONTRACT_STATUS_LABELS, CONTRACT_TYPE_LABELS, labelFor } from '@/lib/content-labels'
import { formatDate } from '@/lib/dates'
import { formatCurrency } from '@/lib/format'
import { mediaUrl } from '@/lib/media'
import { buildMetadata } from '@/lib/seo/metadata'
import { orNotFound } from '@/lib/api/errors'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const contract = await orNotFound(getContract(slug))
  if (contract === null)
    return buildMetadata({ title: 'Contrato no encontrado', path: `/contratacion/${slug}` })
  return buildMetadata({ title: contract.object, description: contract.object, path: contract.url })
}

export default async function ContractDetailPage({ params }: Props) {
  const { slug } = await params
  const contract = await orNotFound(getContract(slug))
  if (contract === null) notFound()

  return (
    <div className="flex flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: 'Inicio', href: '/' },
          { label: 'Transparencia', href: '/transparencia' },
          { label: 'Contratación', href: '/contratacion' },
          { label: contract.number },
        ]}
      />
      <PageHeader
        title={contract.object}
        description={`${labelFor(CONTRACT_TYPE_LABELS, contract.contractType)} ${contract.number} · ${labelFor(CONTRACT_STATUS_LABELS, contract.status)}`}
      />
      <dl className="grid gap-3 rounded-md border border-border bg-surface p-4 sm:grid-cols-2">
        <div>
          <dt className="font-body text-body font-semibold">Contratista</dt>
          <dd className="font-body text-body text-muted">{contract.contractor}</dd>
        </div>
        <div>
          <dt className="font-body text-body font-semibold">Valor</dt>
          <dd className="font-body text-body text-muted">{formatCurrency(contract.value)}</dd>
        </div>
        <div>
          <dt className="font-body text-body font-semibold">Modalidad</dt>
          <dd className="font-body text-body text-muted">{contract.modality ?? 'No registra'}</dd>
        </div>
        <div>
          <dt className="font-body text-body font-semibold">Fechas</dt>
          <dd className="font-body text-body text-muted">
            {formatDate(contract.startDate)} a {formatDate(contract.endDate)}
          </dd>
        </div>
      </dl>
      {contract.secopUrl === null ? null : (
        <a
          href={contract.secopUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-body text-body font-semibold text-link hover:underline"
        >
          Consultar en SECOP
        </a>
      )}
      <section className="flex flex-col gap-3">
        <h2 className="font-heading text-h2 font-bold text-foreground">Documentos contractuales</h2>
        {contract.documents.length === 0 ? (
          <p className="font-body text-body text-muted">No hay documentos publicados.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {contract.documents.map((document) => (
              <li key={document.id}>
                <a
                  href={mediaUrl(document.mediaId)}
                  className="font-body text-body font-semibold text-link hover:underline"
                >
                  {document.title}
                </a>
                <span className="font-body text-body text-muted"> · {document.documentType}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Link
        href="/contratacion"
        className="font-body text-body font-semibold text-link hover:underline"
      >
        Volver a contratación
      </Link>
    </div>
  )
}
