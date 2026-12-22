import Image from 'next/image'
import type { NewsImage } from '@cpgmae/contracts/content'
import { thumbnailUrl } from '@/lib/media'

export function NewsImageGallery({ images }: { images: NewsImage[] }) {
  if (images.length === 0) return null
  const ordered = [...images].sort((left, right) => left.position - right.position)
  return (
    <section aria-labelledby="noticia-imagenes" className="flex flex-col gap-3">
      <h2 id="noticia-imagenes" className="font-heading text-h2 font-bold text-foreground">
        Imágenes de la noticia
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {ordered.map((image) => (
          <li key={image.id}>
            <figure className="flex flex-col gap-2">
              <Image
                src={thumbnailUrl(image.mediaId, 1280)}
                alt={image.altText.length > 0 ? image.altText : image.originalName}
                width={1280}
                height={720}
                unoptimized
                loading="lazy"
                className="h-auto w-full rounded-md border border-border bg-surface"
              />
              {image.caption === null || image.caption.length === 0 ? null : (
                <figcaption className="font-body text-body text-muted">{image.caption}</figcaption>
              )}
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}
