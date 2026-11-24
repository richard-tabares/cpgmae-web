import { mediaUploadResponseSchema } from '@cpgmae/contracts/media'
import { adminMutate } from './client'

export async function uploadAdminMedia(file: File): Promise<string> {
  const formData = new FormData()
  formData.set('file', file)
  const uploaded = await adminMutate((api, headers) =>
    api.postForm('/admin/media', formData, mediaUploadResponseSchema, { headers }),
  )
  return uploaded.data.id
}
