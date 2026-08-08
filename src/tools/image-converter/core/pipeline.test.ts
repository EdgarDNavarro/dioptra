import { describe, expect, it, vi } from 'vitest'
import type { CanvasAdapter, CanvasSource } from './canvas'
import type { OutputFormat } from './pure'
import { createPipeline, needsBackground } from './pipeline'

vi.mock('./heic', () => ({
  convertHeic: vi.fn(async () => new Blob(['heic-png'], { type: 'image/png' })),
}))

function pngFile(name = 'photo.png', size = 8): File {
  return new File([new Uint8Array(size)], name, { type: 'image/png' })
}

function makeAdapter(
  source: Partial<CanvasSource> = {},
): { adapter: CanvasAdapter; decode: ReturnType<typeof vi.fn>; encode: ReturnType<typeof vi.fn> } {
  const decode = vi.fn(async (): Promise<CanvasSource> => ({
    canvas: {} as HTMLCanvasElement,
    width: 800,
    height: 600,
    hasAlpha: false,
    ...source,
  }))
  const encode = vi.fn(async (): Promise<Blob> => new Blob(['out'], { type: 'image/jpeg' }))
  return { adapter: { decode, encode }, decode, encode }
}

describe('needsBackground', () => {
  it('flags alpha to an opaque output format', () => {
    expect(needsBackground('jpeg', true)).toBe(true)
  })

  it('never flags alpha-preserving formats', () => {
    expect(needsBackground('webp', true)).toBe(false)
    expect(needsBackground('png', true)).toBe(false)
  })

  it('never flags opaque sources', () => {
    expect(needsBackground('jpeg', false)).toBe(false)
  })
})

describe('conversion pipeline', () => {
  it('converts an opaque PNG to JPEG with default quality and metadata warning', async () => {
    const { adapter, decode, encode } = makeAdapter()
    const convert = createPipeline(adapter)

    const result = await convert({ file: pngFile(), targetFormat: 'jpeg' })

    expect(decode).toHaveBeenCalledTimes(1)
    expect(result).toMatchObject({
      status: 'done',
      format: 'jpeg',
      filename: 'photo.jpeg',
      metadataLost: true,
      width: 800,
      height: 600,
      hasAlpha: false,
    })
    expect(result.blob).toBeInstanceOf(Blob)
    expect(encode).toHaveBeenCalledWith(expect.anything(), {
      mimeType: 'image/jpeg',
      quality: 0.92,
    })
  })

  it('preserves alpha for WebP output — no background prompt, no flattening', async () => {
    const { adapter, encode } = makeAdapter({ hasAlpha: true })
    const convert = createPipeline(adapter)

    const result = await convert({ file: pngFile(), targetFormat: 'webp' })

    expect(result.status).toBe('done')
    expect(encode).toHaveBeenCalledWith(expect.anything(), {
      mimeType: 'image/webp',
      quality: 0.82,
    })
    expect(encode.mock.calls[0][1].backgroundColor).toBeUndefined()
  })

  it('returns needs-background for alpha PNG to JPEG without a color — never silent flatten', async () => {
    const { adapter, encode } = makeAdapter({ hasAlpha: true })
    const convert = createPipeline(adapter)

    const result = await convert({ file: pngFile(), targetFormat: 'jpeg' })

    expect(result.status).toBe('needs-background')
    expect(result.filename).toBe('photo.jpeg')
    expect(result.metadataLost).toBe(true)
    expect(encode).not.toHaveBeenCalled()
  })

  it('flattens with the chosen background color when one is provided', async () => {
    const { adapter, encode } = makeAdapter({ hasAlpha: true })
    const convert = createPipeline(adapter)

    const result = await convert({
      file: pngFile(),
      targetFormat: 'jpeg',
      backgroundColor: 'red',
    })

    expect(result.status).toBe('done')
    expect(encode).toHaveBeenCalledWith(expect.anything(), {
      mimeType: 'image/jpeg',
      quality: 0.92,
      backgroundColor: 'red',
    })
  })

  it('reflects an explicit quality of 0.5 in encode options', async () => {
    const { adapter, encode } = makeAdapter()
    const convert = createPipeline(adapter)

    await convert({ file: pngFile(), targetFormat: 'jpeg', quality: 0.5 })

    expect(encode.mock.calls[0][1].quality).toBe(0.5)
  })

  it('rejects an oversized file before any decode attempt', async () => {
    const { adapter, decode } = makeAdapter()
    const convert = createPipeline(adapter)
    const huge = pngFile('huge.png')
    Object.defineProperty(huge, 'size', { value: 60 * 1024 * 1024 })

    const result = await convert({ file: huge, targetFormat: 'jpeg' })

    expect(result.status).toBe('error')
    expect(result.error).toBe('file exceeds 50 MB limit')
    expect(result.metadataLost).toBe(false)
    expect(decode).not.toHaveBeenCalled()
  })

  it('blocks decoded images over 16384px per side', async () => {
    const { adapter, encode } = makeAdapter({ width: 20000 })
    const convert = createPipeline(adapter)

    const result = await convert({ file: pngFile(), targetFormat: 'jpeg' })

    expect(result.status).toBe('error')
    expect(result.error).toBe('dimension exceeds 16384px limit')
    expect(encode).not.toHaveBeenCalled()
  })

  it('turns a corrupt source into an error result without throwing', async () => {
    const decode = vi.fn(async () => {
      throw new Error('image decode failed')
    })
    const convert = createPipeline({ decode, encode: vi.fn() })

    await expect(convert({ file: pngFile(), targetFormat: 'jpeg' })).resolves.toMatchObject({
      status: 'error',
    })
  })

  it('rejects an unrecognized input format with a clear error', async () => {
    const { adapter, decode } = makeAdapter()
    const convert = createPipeline(adapter)
    const text = new File([new Uint8Array(4)], 'notes.txt', { type: 'text/plain' })

    const result = await convert({ file: text, targetFormat: 'png' })

    expect(result.status).toBe('error')
    expect(result.error).toBe('unsupported input format')
    expect(decode).not.toHaveBeenCalled()
  })

  it('rejects an output format outside the conversion matrix', async () => {
    const { adapter, decode } = makeAdapter()
    const convert = createPipeline(adapter)

    const result = await convert({ file: pngFile(), targetFormat: 'gif' as OutputFormat })

    expect(result.status).toBe('error')
    expect(result.error).toBe('unsupported output format')
    expect(decode).not.toHaveBeenCalled()
  })

  it('reports decoding then encoding stages via the onStage callback', async () => {
    const stages: string[] = []
    const { adapter } = makeAdapter()
    const convert = createPipeline(adapter)

    await convert({ file: pngFile(), targetFormat: 'jpeg', onStage: (stage) => stages.push(stage) })

    expect(stages).toEqual(['decoding', 'encoding'])
  })

  it('reports only decoding when a background color is required', async () => {
    const stages: string[] = []
    const { adapter } = makeAdapter({ hasAlpha: true })
    const convert = createPipeline(adapter)

    const result = await convert({
      file: pngFile(),
      targetFormat: 'jpeg',
      onStage: (stage) => stages.push(stage),
    })

    expect(result.status).toBe('needs-background')
    expect(stages).toEqual(['decoding'])
  })

  it('decodes HEIC via convertHeic before the canvas stage', async () => {
    const { adapter, decode } = makeAdapter()
    const convert = createPipeline(adapter)
    const heic = new File([new Uint8Array(8)], 'shot.heic', { type: 'image/heic' })

    const result = await convert({ file: heic, targetFormat: 'png' })

    expect(result.status).toBe('done')
    expect(result.filename).toBe('shot.png')
    const decodedBlob = decode.mock.calls[0][0]
    expect(decodedBlob).toBeInstanceOf(Blob)
    await expect(decodedBlob.text()).resolves.toBe('heic-png')
  })
})
