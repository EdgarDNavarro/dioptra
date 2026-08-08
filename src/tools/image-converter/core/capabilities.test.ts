import { afterEach, describe, expect, it, vi } from 'vitest'
import { detectAvifSupport } from './capabilities'

function stubToBlob(probe: (callback: BlobCallback) => void | never) {
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
    this: HTMLCanvasElement,
    callback: BlobCallback,
  ) {
    probe(callback)
  })
}

function avifBlob(): Blob {
  return new Blob([new Uint8Array([1])], { type: 'image/avif' })
}

describe('detectAvifSupport', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('resolves true when the canvas encoder produces an AVIF blob', async () => {
    stubToBlob((callback) => callback(avifBlob()))
    await expect(detectAvifSupport()).resolves.toBe(true)
  })

  it('resolves false when the encoder falls back to another type', async () => {
    stubToBlob((callback) => callback(new Blob([new Uint8Array([1])], { type: 'image/png' })))
    await expect(detectAvifSupport()).resolves.toBe(false)
  })

  it('resolves false when the encoder yields null', async () => {
    stubToBlob((callback) => callback(null))
    await expect(detectAvifSupport()).resolves.toBe(false)
  })

  it('resolves false when the encoder throws', async () => {
    stubToBlob(() => {
      throw new Error('encoder unavailable')
    })
    await expect(detectAvifSupport()).resolves.toBe(false)
  })

  it('resolves false when the canvas API is unavailable', async () => {
    vi.stubGlobal('HTMLCanvasElement', undefined)
    await expect(detectAvifSupport()).resolves.toBe(false)
  })
})
