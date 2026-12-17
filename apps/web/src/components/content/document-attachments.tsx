import type { ContentDocument } from '@cpgmae/contracts/content'
import { MediaFileLink } from '@/components/content/media-image'
import { formatFileSize } from '@/lib/format'

export function DocumentAttachments({ documents }: { documents: ContentDocument[] }) {
  if (documents.length === 0) return null

  return (
    <section aria-label="Documentos adjuntos" className="flex flex-col gap-3">
      <h2 className="font-heading text-h2 font-bold text-foreground">Documentos adjuntos</h2>
      <ul className="flex flex-col gap-2">
        {documents.map((document) => (
          <li
            key={document.mediaId}
            className="flex flex-col gap-1 rounded-md border border-border bg-background p-3"
          >
            <MediaFileLink
              mediaId={document.mediaId}
              className="font-body text-body font-semibold text-link underline underline-offset-4 focus-visible:focus-ring"
            >
              {document.title}
            </MediaFileLink>
            <p className="font-body text-body text-muted">
              {document.originalName} · {formatFileSize(document.sizeBytes)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  )
}
