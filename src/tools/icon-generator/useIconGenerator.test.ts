import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useIconGenerator } from './useIconGenerator'
import type { IconCanvasAdapter } from './core/canvas'

// heic2any requires a Web Worker; jsdom has none, so stub the import.
vi.mock('../image-converter/core/heic', () => ({
  convertHeic: vi.fn().mockResolvedValue(new Blob(['png'], { type: 'image/png' })),
}))

function createMockAdapter(): IconCanvasAdapter {
  return {
    decode: vi.fn().mockResolvedValue({ naturalWidth: 800, naturalHeight: 600 } as HTMLImageElement),
    cropToSquare: vi.fn().mockResolvedValue({
      width: 600,
      height: 600,
      data: new Uint8ClampedArray(600 * 600 * 4),
      colorSpace: 'srgb',
    } as ImageData),
    resizeTo: vi.fn().mockResolvedValue(new Blob(['fake-png-data'], { type: 'image/png' })),
  }
}

describe('useIconGenerator', () => {
  let adapter: IconCanvasAdapter

  beforeEach(() => {
    adapter = createMockAdapter()
  })

  it('starts in idle state', () => {
    const { result } = renderHook(() => useIconGenerator(adapter))
    expect(result.current.state.phase).toBe('idle')
    expect(result.current.state.file).toBeNull()
    expect(result.current.state.error).toBeNull()
  })

  it('transitions to processing when process() is called', async () => {
    const { result } = renderHook(() => useIconGenerator(adapter))
    const file = new File(['test'], 'test.png', { type: 'image/png' })

    await act(async () => {
      // Don't await — we want to check processing state
      result.current.process(file)
    })

    // The state should be processing (or done, since mock is fast)
    expect(['processing', 'done']).toContain(result.current.state.phase)
  })

  it('completes processing and enters done state with result', async () => {
    const { result } = renderHook(() => useIconGenerator(adapter))
    const file = new File(['test'], 'test.png', { type: 'image/png' })

    await act(async () => {
      await result.current.process(file)
    })

    expect(result.current.state.phase).toBe('done')
    expect(result.current.state.result).not.toBeNull()
    expect(result.current.state.result!.pngs).toHaveLength(8)
    expect(result.current.state.result!.favicon).toBeDefined()
    expect(result.current.state.result!.favicon.filename).toBe('favicon.ico')
  })

  it('detects landscape aspect ratio', async () => {
    adapter.decode = vi.fn().mockResolvedValue({ naturalWidth: 1200, naturalHeight: 800 } as HTMLImageElement)
    const { result } = renderHook(() => useIconGenerator(adapter))
    const file = new File(['test'], 'test.png', { type: 'image/png' })

    await act(async () => {
      await result.current.process(file)
    })

    expect(result.current.state.sourceAspectRatio).toBe('landscape')
    expect(result.current.state.result!.cropped).toBe(true)
  })

  it('detects portrait aspect ratio', async () => {
    adapter.decode = vi.fn().mockResolvedValue({ naturalWidth: 600, naturalHeight: 900 } as HTMLImageElement)
    const { result } = renderHook(() => useIconGenerator(adapter))
    const file = new File(['test'], 'test.png', { type: 'image/png' })

    await act(async () => {
      await result.current.process(file)
    })

    expect(result.current.state.sourceAspectRatio).toBe('portrait')
    expect(result.current.state.result!.cropped).toBe(true)
  })

  it('sets upscale warning when input is smaller than 1024px', async () => {
    adapter.decode = vi.fn().mockResolvedValue({ naturalWidth: 200, naturalHeight: 200 } as HTMLImageElement)
    const { result } = renderHook(() => useIconGenerator(adapter))
    const file = new File(['test'], 'test.png', { type: 'image/png' })

    await act(async () => {
      await result.current.process(file)
    })

    expect(result.current.state.upscaleWarning).toBe(true)
    expect(result.current.state.result!.upscaled).toBe(true)
  })

  it('does not set upscale warning for 1024px input', async () => {
    adapter.decode = vi.fn().mockResolvedValue({ naturalWidth: 1024, naturalHeight: 1024 } as HTMLImageElement)
    const { result } = renderHook(() => useIconGenerator(adapter))
    const file = new File(['test'], 'test.png', { type: 'image/png' })

    await act(async () => {
      await result.current.process(file)
    })

    expect(result.current.state.upscaleWarning).toBe(false)
  })

  it('enters error state on unsupported format', async () => {
    const { result } = renderHook(() => useIconGenerator(adapter))
    const file = new File(['<svg></svg>'], 'test.svg', { type: 'image/svg+xml' })

    await act(async () => {
      await result.current.process(file)
    })

    expect(result.current.state.phase).toBe('error')
    expect(result.current.state.error).toContain('unsupported format')
  })

  it('enters error state when file exceeds size limit', async () => {
    const { result } = renderHook(() => useIconGenerator(adapter))
    // 51 MB "file"
    const largeFile = new File([new ArrayBuffer(51 * 1024 * 1024)], 'huge.png', { type: 'image/png' })

    await act(async () => {
      await result.current.process(largeFile)
    })

    expect(result.current.state.phase).toBe('error')
    expect(result.current.state.error).toContain('50 MB')
  })

  it('reset() clears state back to idle', async () => {
    const { result } = renderHook(() => useIconGenerator(adapter))
    const file = new File(['test'], 'test.png', { type: 'image/png' })

    await act(async () => {
      await result.current.process(file)
    })
    expect(result.current.state.phase).toBe('done')

    act(() => {
      result.current.reset()
    })

    expect(result.current.state.phase).toBe('idle')
    expect(result.current.state.result).toBeNull()
    expect(result.current.state.file).toBeNull()
    expect(result.current.state.error).toBeNull()
  })
})
