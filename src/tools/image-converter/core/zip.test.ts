import { describe, expect, it } from 'vitest'
import JSZip from 'jszip'
import { createZip } from './zip'

describe('createZip', () => {
  it('packages converted files under their output names', async () => {
    const zipBlob = await createZip([
      { name: 'photo.webp', blob: new Blob(['webp-bytes'], { type: 'image/webp' }) },
      { name: 'logo.png', blob: new Blob(['png-bytes'], { type: 'image/png' }) },
    ])

    expect(zipBlob.type).toBe('application/zip')
    const zip = await JSZip.loadAsync(zipBlob)
    const names = Object.keys(zip.files)
    expect(names).toEqual(expect.arrayContaining(['photo.webp', 'logo.png']))
    await expect(zip.file('photo.webp')!.async('text')).resolves.toBe('webp-bytes')
    await expect(zip.file('logo.png')!.async('text')).resolves.toBe('png-bytes')
  })

  it('produces a valid empty zip for no files', async () => {
    const zipBlob = await createZip([])

    const zip = await JSZip.loadAsync(zipBlob)
    expect(Object.keys(zip.files)).toHaveLength(0) // loads as a valid archive with no entries
  })
})
