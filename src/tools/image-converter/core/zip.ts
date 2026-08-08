import JSZip from 'jszip'

export interface ConvertedFile {
  name: string
  blob: Blob
}

/** Package finished outputs into a single downloadable zip (design decision 5). */
export async function createZip(files: readonly ConvertedFile[]): Promise<Blob> {
  const zip = new JSZip()
  for (const file of files) {
    zip.file(file.name, file.blob)
  }
  return zip.generateAsync({ type: 'blob' })
}
