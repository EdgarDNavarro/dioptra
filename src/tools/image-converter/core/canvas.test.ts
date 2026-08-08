import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CanvasSource } from './canvas'
import { BrowserCanvasAdapter, hasAlphaFromCanvas } from './canvas'

interface FakeCtx {
  getImageData: ReturnType<typeof vi.fn>
  drawImage: ReturnType<typeof vi.fn>
  fillStyle: unknown
  fillRect: ReturnType<typeof vi.fn>
  save: ReturnType<typeof vi.fn>
  restore: ReturnType<typeof vi.fn>
}

function fakeCtx(imageData: { width: number; height: number; data: Uint8ClampedArray }): FakeCtx {
  return {
    getImageData: vi.fn(() => imageData),
    drawImage: vi.fn(),
    fillStyle: '',
    fillRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
  }
}

function opaqueData(pixelCount: number): Uint8ClampedArray {
  const data = new Uint8ClampedArray(pixelCount * 4)
  for (let i = 3; i < data.length; i += 4) data[i] = 255
  return data
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('hasAlphaFromCanvas', () => {
  function canvasWith(ctx: FakeCtx): HTMLCanvasElement {
    return { getContext: vi.fn(() => ctx), width: 1, height: 1 } as unknown as HTMLCanvasElement
  }

  it('returns false for a fully opaque canvas', () => {
    const ctx = fakeCtx({ width: 2, height: 1, data: opaqueData(2) })
    expect(hasAlphaFromCanvas(canvasWith(ctx))).toBe(false)
  })

  it('returns true when any pixel has an alpha channel below 255', () => {
    const data = opaqueData(2)
    data[3] = 0 // first pixel fully transparent
    const ctx = fakeCtx({ width: 2, height: 1, data })
    expect(hasAlphaFromCanvas(canvasWith(ctx))).toBe(true)
  })

  it('scans tall canvases in bands and still finds late alpha', () => {
    const firstBand = { width: 2, height: 64, data: opaqueData(2 * 64) }
    const secondBandData = opaqueData(2)
    secondBandData[7] = 128 // semi-transparent pixel in the second band
    const secondBand = { width: 2, height: 1, data: secondBandData }
    const ctx = {
      getImageData: vi
        .fn()
        .mockReturnValueOnce(firstBand)
        .mockReturnValueOnce(secondBand),
      drawImage: vi.fn(),
      fillStyle: '',
      fillRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
    }
    const canvas = { getContext: vi.fn(() => ctx), width: 2, height: 65 } as unknown as HTMLCanvasElement
    expect(hasAlphaFromCanvas(canvas)).toBe(true)
    expect(ctx.getImageData).toHaveBeenCalledTimes(2)
    expect(ctx.getImageData.mock.calls[1][1]).toBe(64) // second band starts at y=64
  })

  it('treats a missing 2d context as no alpha', () => {
    const canvas = { getContext: vi.fn(() => null), width: 1, height: 1 } as unknown as HTMLCanvasElement
    expect(hasAlphaFromCanvas(canvas)).toBe(false)
  })
})

describe('BrowserCanvasAdapter.decode', () => {
  it('draws the bitmap and reports its dimensions and alpha state', async () => {
    const ctx = fakeCtx({ width: 40, height: 30, data: opaqueData(40 * 30) })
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
    expect(source.canvas).toBeInstanceOf(HTMLCanvasElement)
    expect(ctx.drawImage).toHaveBeenCalledWith(bitmap, 0, 0)
  })

  it('rejects when the source cannot be decoded', async () => {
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

describe('BrowserCanvasAdapter.encode', () => {
  function sourceCanvas(toBlob: (cb: (blob: Blob | null) => void) => void): HTMLCanvasElement {
    return {
      toBlob,
      getContext: vi.fn(() => null),
      width: 10,
      height: 10,
    } as unknown as HTMLCanvasElement
  }

  it('encodes through toBlob with the requested mime type and quality', async () => {
    const toBlob = vi.fn((cb: (blob: Blob | null) => void) =>
      cb(new Blob(['jpeg'], { type: 'image/jpeg' })),
    )
    const source: CanvasSource = {
      canvas: sourceCanvas(toBlob),
      width: 10,
      height: 10,
      hasAlpha: true,
    }

    const blob = await new BrowserCanvasAdapter().encode(source, {
      mimeType: 'image/jpeg',
      quality: 0.5,
    })

    expect(blob).toBeInstanceOf(Blob)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.5)
  })

  it('flattens alpha onto the background color before encoding', async () => {
    const toBlob = vi.fn((cb: (blob: Blob | null) => void) =>
      cb(new Blob(['flat'], { type: 'image/jpeg' })),
    )
    const ctx = fakeCtx({ width: 10, height: 10, data: opaqueData(100) })
    const created = { toBlob, getContext: vi.fn(() => ctx), width: 10, height: 10 }
    vi.spyOn(document, 'createElement').mockReturnValue(
      created as unknown as HTMLCanvasElement,
    )
    const source: CanvasSource = {
      canvas: sourceCanvas(vi.fn()),
      width: 10,
      height: 10,
      hasAlpha: true,
    }

    await new BrowserCanvasAdapter().encode(source, {
      mimeType: 'image/jpeg',
      quality: 0.92,
      backgroundColor: 'red',
    })

    expect(created.getContext).toHaveBeenCalledWith('2d')
    expect(ctx.fillStyle).toBe('red')
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 10, 10)
    expect(ctx.drawImage).toHaveBeenCalledWith(source.canvas, 0, 0)
    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.92)
  })

  it('rejects when the canvas produces no blob', async () => {
    const source: CanvasSource = {
      canvas: sourceCanvas(vi.fn((cb) => cb(null))),
      width: 10,
      height: 10,
      hasAlpha: false,
    }

    await expect(
      new BrowserCanvasAdapter().encode(source, { mimeType: 'image/png' }),
    ).rejects.toThrow('could not encode image')
  })
})
