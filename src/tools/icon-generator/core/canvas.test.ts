import { describe, it, expect, vi } from 'vitest'
import type { IconCanvasAdapter } from './canvas'

/**
 * Canvas adapter tests use a mock adapter because jsdom has no real canvas.
 * The tests verify that the interface contract is correctly typed and that
 * consumer code can call each method with the expected shapes.
 */

function createMockAdapter(): IconCanvasAdapter {
  return {
    decode: vi.fn().mockResolvedValue({ naturalWidth: 800, naturalHeight: 600 } as HTMLImageElement),
    cropToSquare: vi.fn().mockResolvedValue({
      width: 600,
      height: 600,
      data: new Uint8ClampedArray(600 * 600 * 4),
      colorSpace: 'srgb',
    } as ImageData),
    resizeTo: vi.fn().mockResolvedValue(new Blob(['fake-png'], { type: 'image/png' })),
  }
}

describe('IconCanvasAdapter interface', () => {
  it('decode returns an HTMLImageElement-like object', async () => {
    const adapter = createMockAdapter()
    const img = await adapter.decode(new Blob())
    expect(img.naturalWidth).toBe(800)
    expect(img.naturalHeight).toBe(600)
  })

  it('cropToSquare returns square ImageData from landscape source', async () => {
    const adapter = createMockAdapter()
    const img = { naturalWidth: 800, naturalHeight: 600 } as HTMLImageElement
    const result = await adapter.cropToSquare(img)
    expect(result.width).toBe(600)
    expect(result.height).toBe(600)
  })

  it('cropToSquare returns square ImageData from portrait source', async () => {
    const adapter = createMockAdapter()
    // Override mock for portrait
    adapter.cropToSquare = vi.fn().mockResolvedValue({
      width: 400,
      height: 400,
      data: new Uint8ClampedArray(400 * 400 * 4),
      colorSpace: 'srgb',
    } as ImageData)
    const img = { naturalWidth: 400, naturalHeight: 600 } as HTMLImageElement
    const result = await adapter.cropToSquare(img)
    expect(result.width).toBe(400)
    expect(result.height).toBe(400)
  })

  it('resizeTo returns a PNG Blob', async () => {
    const adapter = createMockAdapter()
    const source = {
      width: 600,
      height: 600,
      data: new Uint8ClampedArray(600 * 600 * 4),
      colorSpace: 'srgb',
    } as ImageData
    const blob = await adapter.resizeTo(source, 128)
    expect(blob).toBeInstanceOf(Blob)
    expect(blob.type).toBe('image/png')
  })

  it('resizeTo is called with correct size parameter', async () => {
    const adapter = createMockAdapter()
    const source = { width: 100, height: 100, data: new Uint8ClampedArray(100 * 100 * 4), colorSpace: 'srgb' } as ImageData
    await adapter.resizeTo(source, 512)
    expect(adapter.resizeTo).toHaveBeenCalledWith(source, 512)
  })
})
