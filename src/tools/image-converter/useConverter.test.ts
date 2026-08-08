import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { useConverter } from './useConverter'
import type { CanvasSource } from './core/canvas'
import { MAX_FILE_SIZE } from './core/limits'
import type { EncodeOptions } from './core/pure'

// heic2any references `Worker` at import time, which jsdom lacks; the HEIC
// boundary is mocked exactly as in core/pipeline.test.ts (real pipeline, fake adapter).
vi.mock('./core/heic', () => ({
  convertHeic: vi.fn(async () => new Blob(['heic-png'], { type: 'image/png' })),
}))

function pngFile(name = 'photo.png', size = 8): File {
  return new File([new Uint8Array(size)], name, { type: 'image/png' })
}

function makeSource(hasAlpha = false): CanvasSource {
  return { canvas: {} as HTMLCanvasElement, width: 100, height: 100, hasAlpha }
}

function makeAdapter(opts: { hasAlpha?: boolean; failDecode?: boolean } = {}) {
  const decode = vi.fn(async (): Promise<CanvasSource> => {
    if (opts.failDecode) throw new Error('decode failed')
    return makeSource(opts.hasAlpha ?? false)
  })
  const encode = vi.fn(
    async (_source: CanvasSource, _options: EncodeOptions): Promise<Blob> =>
      new Blob(['out'], { type: 'image/jpeg' }),
  )
  return { adapter: { decode, encode }, decode, encode }
}

/** Adapter whose decode is gated so tests can observe sequential execution. */
function makeGatedAdapter() {
  const gates: Array<() => void> = []
  const decode = vi.fn(
    () =>
      new Promise<CanvasSource>((resolve) => {
        gates.push(() => resolve(makeSource(false)))
      }),
  )
  const encode = vi.fn(
    async (_source: CanvasSource, _options: EncodeOptions): Promise<Blob> =>
      new Blob(['out'], { type: 'image/jpeg' }),
  )
  return { adapter: { decode, encode }, decode, encode, gates }
}

describe('useConverter batch management', () => {
  it('adds files as pending entries with previews and moves the batch to ready', () => {
    const { result } = renderHook(() => useConverter({ adapter: makeAdapter().adapter }))

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png')])
    })

    expect(result.current.files).toHaveLength(2)
    expect(result.current.files[0]).toMatchObject({ status: 'pending', preview: 'blob:test-1' })
    expect(result.current.files[1].preview).toBe('blob:test-2')
    expect(result.current.files[0].id).not.toBe(result.current.files[1].id)
    expect(result.current.batchStatus).toBe('ready')
  })

  it('rejects a batch over 10 files with a clear limit error', () => {
    const { result } = renderHook(() => useConverter({ adapter: makeAdapter().adapter }))
    const ten = Array.from({ length: 10 }, (_, i) => pngFile(`f${i}.png`))

    act(() => {
      result.current.addFiles(ten)
    })
    expect(result.current.files).toHaveLength(10)

    act(() => {
      result.current.addFiles([pngFile('eleventh.png')])
    })

    expect(result.current.files).toHaveLength(10)
    expect(result.current.batchStatus).toBe('error')
    expect(result.current.batchError).toBe('batch exceeds 10 file limit')
  })

  it('rejects a selection containing no supported images', () => {
    const { result } = renderHook(() => useConverter({ adapter: makeAdapter().adapter }))
    const notes = new File([new Uint8Array(4)], 'notes.txt', { type: 'text/plain' })

    act(() => {
      result.current.addFiles([notes])
    })

    expect(result.current.files).toHaveLength(0)
    expect(result.current.batchError).toBe('no supported image files in selection')
  })

  it('rejects an oversized file immediately with a clear message', () => {
    const { result } = renderHook(() => useConverter({ adapter: makeAdapter().adapter }))
    const huge = new File([new ArrayBuffer(MAX_FILE_SIZE + 1)], 'huge.png', { type: 'image/png' })

    act(() => {
      result.current.addFiles([huge])
    })

    expect(result.current.files).toHaveLength(0)
    expect(result.current.batchStatus).toBe('error')
    expect(result.current.batchError).toBe('file exceeds 50 MB limit')
  })

  it('rejects the whole selection when any file in it is oversized', () => {
    const { result } = renderHook(() => useConverter({ adapter: makeAdapter().adapter }))
    const huge = new File([new ArrayBuffer(MAX_FILE_SIZE + 1)], 'huge.png', { type: 'image/png' })

    act(() => {
      result.current.addFiles([pngFile('ok.png'), huge])
    })

    expect(result.current.files).toHaveLength(0)
    expect(result.current.batchError).toBe('file exceeds 50 MB limit')
  })

  it('ignores unsupported files inside a mixed selection', () => {
    const { result } = renderHook(() => useConverter({ adapter: makeAdapter().adapter }))

    act(() => {
      result.current.addFiles([pngFile('a.png'), new File([], 'x.txt', { type: 'text/plain' })])
    })

    expect(result.current.files).toHaveLength(1)
    expect(result.current.files[0].file.name).toBe('a.png')
  })

  it('removes a single file and clears the whole batch', () => {
    const { result } = renderHook(() => useConverter({ adapter: makeAdapter().adapter }))

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png')])
    })
    act(() => {
      result.current.removeFile(result.current.files[0].id)
    })

    expect(result.current.files).toHaveLength(1)
    expect(result.current.files[0].file.name).toBe('b.png')

    act(() => {
      result.current.clearAll()
    })
    expect(result.current.files).toHaveLength(0)
    expect(result.current.batchStatus).toBe('idle')
  })

  it('does not start a conversion for an empty batch', () => {
    const { result } = renderHook(() => useConverter({ adapter: makeAdapter().adapter }))

    act(() => {
      result.current.convert()
    })

    expect(result.current.batchStatus).toBe('idle')
  })
})

describe('useConverter sequential queue', () => {
  it('converts files one at a time through decoding/encoding to done', async () => {
    const { adapter, decode, gates } = makeGatedAdapter()
    const { result } = renderHook(() => useConverter({ adapter, initialTargetFormat: 'jpeg' }))

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png'), pngFile('c.png')])
    })
    act(() => {
      result.current.convert()
    })

    expect(result.current.batchStatus).toBe('converting')
    expect(result.current.files[0].status).toBe('decoding')
    expect(decode).toHaveBeenCalledTimes(1)

    await act(async () => {
      gates[0]()
    })
    await waitFor(() => expect(result.current.files[0].status).toBe('done'))
    expect(decode).toHaveBeenCalledTimes(2)

    await act(async () => {
      gates[1]()
    })
    await act(async () => {
      gates[2]()
    })
    await waitFor(() => expect(result.current.batchStatus).toBe('done'))
    expect(result.current.files.every((file) => file.status === 'done')).toBe(true)
    expect(result.current.files.every((file) => file.metadataLost === true)).toBe(true)
    expect(result.current.files[0].filename).toBe('a.jpeg')
  })

  it('pauses on alpha-to-opaque and exposes the file as pendingBackground', async () => {
    const { adapter, encode } = makeAdapter({ hasAlpha: true })
    const { result } = renderHook(() => useConverter({ adapter, initialTargetFormat: 'jpeg' }))

    act(() => {
      result.current.addFiles([pngFile('transparent.png')])
    })
    act(() => {
      result.current.convert()
    })

    await waitFor(() => expect(result.current.files[0].status).toBe('needs-background'))
    expect(result.current.batchStatus).toBe('converting')
    expect(result.current.pendingBackground?.file.name).toBe('transparent.png')
    expect(encode).not.toHaveBeenCalled()
  })

  it('resumes with the chosen background color and continues the batch', async () => {
    // a.png always decodes with alpha (the re-run with a background re-decodes it)
    const decode = vi.fn(
      async (blob: Blob): Promise<CanvasSource> =>
        makeSource((blob as File).name === 'a.png'),
    )
    const encode = vi.fn(
      async (_source: CanvasSource, _options: EncodeOptions): Promise<Blob> =>
        new Blob(['out'], { type: 'image/jpeg' }),
    )
    const { result } = renderHook(() =>
      useConverter({ adapter: { decode, encode }, initialTargetFormat: 'jpeg' }),
    )

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png')])
    })
    act(() => {
      result.current.convert()
    })

    await waitFor(() => expect(result.current.pendingBackground).not.toBeNull())
    act(() => {
      result.current.resolveBackground('#ffffff')
    })

    await waitFor(() => expect(result.current.files[0].status).toBe('done'))
    expect(encode.mock.calls[0][1]).toMatchObject({
      mimeType: 'image/jpeg',
      backgroundColor: '#ffffff',
    })
    await waitFor(() => expect(result.current.files[1].status).toBe('done'))
    expect(result.current.batchStatus).toBe('done')
  })

  it('aborts after the in-flight file, keeping completed files', async () => {
    const { adapter, gates } = makeGatedAdapter()
    const { result } = renderHook(() => useConverter({ adapter, initialTargetFormat: 'jpeg' }))

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png'), pngFile('c.png')])
    })
    act(() => {
      result.current.convert()
    })
    await act(async () => {
      gates[0]()
    })
    await waitFor(() => expect(result.current.files[0].status).toBe('done'))

    act(() => {
      result.current.abort()
    })
    await act(async () => {
      gates[1]()
    })

    await waitFor(() => expect(result.current.batchStatus).toBe('ready'))
    expect(result.current.files[1].status).toBe('done')
    expect(result.current.files[2].status).toBe('pending')
  })

  it('marks a corrupt file as error and continues the batch', async () => {
    let decodeCalls = 0
    const decode = vi.fn(async (): Promise<CanvasSource> => {
      decodeCalls += 1
      if (decodeCalls === 2) throw new Error('image decode failed')
      return makeSource(false)
    })
    const encode = vi.fn(async (): Promise<Blob> => new Blob(['out'], { type: 'image/jpeg' }))
    const { result } = renderHook(() =>
      useConverter({ adapter: { decode, encode }, initialTargetFormat: 'jpeg' }),
    )

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png'), pngFile('c.png')])
    })
    act(() => {
      result.current.convert()
    })

    await waitFor(() => expect(result.current.files[1].status).toBe('error'))
    expect(result.current.files[1].error).toMatch(/corrupt/)
    await waitFor(() => expect(result.current.batchStatus).toBe('done'))
    expect(result.current.files[0].status).toBe('done')
    expect(result.current.files[2].status).toBe('done')
  })
})

describe('useConverter options', () => {
  it('passes the chosen quality into encode options', async () => {
    const { adapter, encode } = makeAdapter()
    const { result } = renderHook(() => useConverter({ adapter, initialTargetFormat: 'jpeg' }))

    act(() => {
      result.current.addFiles([pngFile('a.png')])
    })
    act(() => {
      result.current.setQuality(0.5)
    })
    act(() => {
      result.current.convert()
    })

    await waitFor(() => expect(result.current.files[0].status).toBe('done'))
    expect(encode.mock.calls[0][1].quality).toBe(0.5)
  })

  it('resets completed files to pending when the target format changes', async () => {
    const { adapter } = makeAdapter()
    const { result } = renderHook(() => useConverter({ adapter, initialTargetFormat: 'jpeg' }))

    act(() => {
      result.current.addFiles([pngFile('a.png')])
    })
    act(() => {
      result.current.convert()
    })
    await waitFor(() => expect(result.current.files[0].status).toBe('done'))

    act(() => {
      result.current.setTargetFormat('webp')
    })

    expect(result.current.targetFormat).toBe('webp')
    expect(result.current.files[0].status).toBe('pending')
    expect(result.current.batchStatus).toBe('ready')
  })
})
