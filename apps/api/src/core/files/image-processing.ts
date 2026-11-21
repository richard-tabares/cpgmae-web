import sharp from 'sharp'
import { AppError } from '../../http/errors/app-error.js'

export type ProcessedImage = {
  buffer: Buffer
  width: number
  height: number
  thumbnails: Record<320 | 768 | 1280, Buffer>
}

export async function processImage(buffer: Buffer): Promise<ProcessedImage> {
  const input = sharp(buffer).rotate()
  const metadata = await input.metadata()
  const format = metadata.format === 'png' || metadata.format === 'webp' ? metadata.format : 'jpeg'
  const processed = await input.toFormat(format).toBuffer()
  const processedMetadata = await sharp(processed).metadata()

  if ((processedMetadata.width ?? 0) > 8000 || (processedMetadata.height ?? 0) > 8000) {
    throw new AppError('VALIDATION_ERROR', 'La imagen supera las dimensiones permitidas.')
  }

  const thumbnails = {
    320: await createThumbnail(processed, 320),
    768: await createThumbnail(processed, 768),
    1280: await createThumbnail(processed, 1280),
  }

  return {
    buffer: processed,
    width: processedMetadata.width ?? 0,
    height: processedMetadata.height ?? 0,
    thumbnails,
  }
}

async function createThumbnail(buffer: Buffer, width: 320 | 768 | 1280): Promise<Buffer> {
  return sharp(buffer).resize({ width, withoutEnlargement: true }).webp().toBuffer()
}
