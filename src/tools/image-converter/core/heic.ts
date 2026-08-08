import heic2any from 'heic2any'

/** HEIC/HEIF is always decoded to a PNG blob before the Canvas stage (design decision 3). */
export async function convertHeic(file: File): Promise<Blob> {
  const result = await heic2any({ blob: file, toType: 'image/png' })
  return Array.isArray(result) ? result[0] : result
}
