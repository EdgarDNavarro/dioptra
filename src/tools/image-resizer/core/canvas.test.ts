import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CanvasSource } from '../../image-converter/core/canvas'
import { BrowserCanvasAdapter } from './canvas'
import { computeResize } from './pure'
import type { ComputeResizeOutput } from './pure'

interface FakeCanvasCtx {
  getImageData?: ReturnType<typeof vi.fn>
  drawImage: ReturnType<typeof vi.fn>
  fillStyle: string
  fillRect: ReturnType<typeof vi.fn>
}

type ToBlobFn = (cb: (blob: Blob | null) => void) => void

function opaqueData(pixelCount: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(pixelCount * 4)
  for (let i = 3; i < data.length; i += 4) data[i] = 255
  return data
}

/** A fake HTMLCanvasElement used as the drawImage source. */
function makeSource(): CanvasSource {
  const canvas = {
    toBlob: vi.fn(),
    getContext: vi.fn(() => null),
    width: 2000,
    height: 1000,
  } as unknown as HTMLCanvasElement
  return { canvas, width: 2000, height: 1000, hasAlpha: false }
}

/** Point document.createElement at a fake output canvas capturing ctx + toBlob. */
function stubOutputCanvas(ctx: FakeCanvasCtx, toBlob: ToBlobFn): void {
  vi.spyOn(document, 'createElement').mockReturnValue({
    toBlob,
    getContext: vi.fn(() => ctx),
    width: 0,
    height: 0,
  } as unknown as HTMLCanvasElement)
}

function fitGeometry(srcW: number, srcH: number, targetW: number, targetH: number): ComputeResizeOutput {
  return computeResize({ srcW, srcH, targetW, targetH, mode: 'fit' })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('BrowserCanvasAdapter.decode', () => {
  it('draws the bitmap onto a canvas and reports dimensions and alpha state', async () => {
    const ctx: FakeCanvasCtx = {
      getImageData: vi.fn(() => ({ width: 40, height: 30, data: opaqueData(40 * 30) })),
      drawImage: vi.fn(),
      fillStyle: '',
      fillRect: vi.fn(),
    }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      ctx as unknown as CanvasRenderingContext2D,
    )
    const bitmap = { width: 40, height: 30 } as ImageBitmap
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => bitmap),
    )

    const source = await new BrowserCanvasAdapter().decode(new Blob(['x'], { type: 'image/png' }))

    expect(source.width).toBe(40)
    expect(source.height).toBe(30)
    expect(source.hasAlpha).toBe(false)
    expect(ctx.drawImage).toHaveBeenCalledWith(bitmap, 0, 0)
  })

  it('rejects when the blob cannot be decoded', async () => {
    vi.stubGlobal(
      'createImageBitmap',
      vi.fn(async () => {
        throw new Error('image decode failed')
      }),
    )

    await expect(new BrowserCanvasAdapter().decode(new Blob(['junk']))).rejects.toThrow(
      'image decode failed',
    )
  })
})

describe('BrowserCanvasAdapter.resize', () => {
  it('resizes PNG in Fit mode without a white fill and encodes as image/png', async () => {
    // GIVEN a decoded 2000×1000 source and Fit geometry for 800×600
    // WHEN resizing to PNG
    // THEN no fill is applied (PNG preserves alpha) and toBlob gets image/png
    const geometry = fitGeometry(2000, 1000, 800, 600)
    const ctx: FakeCanvasCtx = { drawImage: vi.fn(), fillStyle: '', fillRect: vi.fn() }
    const toBlob = vi.fn((cb: (blob: Blob | null) => void) =>
      cb(new Blob(['png'], { type: 'image/png' })),
    )
    stubOutputCanvas(ctx, toBlob)
    const source = makeSource()

    const blob = await new BrowserCanvasAdapter().resize(source, geometry, 'png')

    expect(blob).toBeInstanceOf(Blob)
    expect(ctx.fillRect).not.toHaveBeenCalled()
    expect(ctx.drawImage).toHaveBeenCalledWith(source.canvas, 0, 100, 800, 400)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/png', undefined)
  })

  it('fills the canvas white before drawing for JPEG Fit output', async () => {
    // GIVEN Fit mode and JPEG output
    // WHEN resizing
    // THEN the letterbox area is filled white before the draw and quality is passed to toBlob
    const geometry = fitGeometry(2000, 1000, 800, 600)
    const ctx: FakeCanvasCtx = { drawImage: vi.fn(), fillStyle: '', fillRect: vi.fn() }
    const toBlob = vi.fn((cb: (blob: Blob | null) => void) =>
      cb(new Blob(['jpeg'], { type: 'image/jpeg' })),
    )
    stubOutputCanvas(ctx, toBlob)

    await new BrowserCanvasAdapter().resize(makeSource(), geometry, 'jpeg', 0.5)

    expect(ctx.fillStyle).toBe('#ffffff')
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 800, 600)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.5)
  })

  it('does not white-fill JPEG Cover output (no letterbox)', async () => {
    // GIVEN Cover mode and JPEG output
    // WHEN resizing
    // THEN no fill is applied and the crop rect is drawn at a negative offset
    const geometry = computeResize({ srcW: 2000, srcH: 1000, targetW: 800, targetH: 600, mode: 'cover' })
    const ctx: FakeCanvasCtx = { drawImage: vi.fn(), fillStyle: '', fillRect: vi.fn() }
    const toBlob = vi.fn((cb: (blob: Blob | null) => void) =>
      cb(new Blob(['jpeg'], { type: 'image/jpeg' })),
    )
    stubOutputCanvas(ctx, toBlob)
    const source = makeSource()

    await new BrowserCanvasAdapter().resize(source, geometry, 'jpeg', 0.92)

    expect(ctx.fillRect).not.toHaveBeenCalled()
    expect(ctx.drawImage).toHaveBeenCalledWith(source.canvas, -200, 0, 1200, 600)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.92)
  })

  it('rejects when the canvas produces no blob', async () => {
    const geometry = fitGeometry(10, 10, 5, 5)
    const ctx: FakeCanvasCtx = { drawImage: vi.fn(), fillStyle: '', fillRect: vi.fn() }
    stubOutputCanvas(ctx, vi.fn((cb: (blob: Blob | null) => void) => cb(null)))

    await expect(new BrowserCanvasAdapter().resize(makeSource(), geometry, 'png')).rejects.toThrow(
      'could not encode image',
    )
  })
})
