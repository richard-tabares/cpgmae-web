import Link from 'next/link'
import type { TransparencyItem } from '@cpgmae/contracts/mission'

type Props = {
  name: string
  description: string | null
  item: TransparencyItem | null
}

const cardClassName =
  'flex w-full flex-col gap-1 rounded-md border border-border bg-background p-4 focus-visible:focus-ring'

export function TransparencySubsectionLink({ name, description, item }: Props) {
  if (item === null) {
    return (
      <div className={cardClassName}>
        <h3 className="font-heading text-h3 font-bold text-foreground">{name}</h3>
        {description === null ? null : (
          <p className="font-body text-body text-muted">{description}</p>
        )}
        <p className="font-body text-body text-muted">
          Esta subsección aún no tiene contenido publicado.
        </p>
      </div>
    )
  }

  const content = (
    <>
      <h3 className="font-heading text-h3 font-bold text-foreground">{name}</h3>
      {description === null ? null : (
        <p className="font-body text-body text-muted">{description}</p>
      )}
    </>
  )

  const openInNewTab = item.isExternal || item.contentType === 'media'
  if (openInNewTab) {
    return (
      <a
        href={item.contentUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`${cardClassName} hover:border-action hover:bg-surface`}
      >
        {content}
      </a>
    )
  }

  return (
    <Link href={item.contentUrl} className={`${cardClassName} hover:border-action hover:bg-surface`}>
      {content}
    </Link>
  )
}
