import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { CanvasSource } from '../image-converter/core/canvas'
import { BATCH_LIMIT_MESSAGE, DEFAULT_CONFIG, HEIC_REJECT_MESSAGE, useResizer } from './useResizer'
import type { ComputeResizeOutput, OutputFormat } from './core/pure'

function pngFile(name = 'photo.png', size = 8): File {
  return new File([new Uint8Array(size)], name, { type: 'image/png' })
}

function heicFile(name = 'photo.heic', size = 8): File {
  return new File([new Uint8Array(size)], name, { type: 'image/heic' })
}

function makeSource(width = 2000, height = 1000): CanvasSource {
  return { canvas: {} as HTMLCanvasElement, width, height, hasAlpha: false }
}

function makeAdapter(opts: { srcW?: number; srcH?: number; failDecode?: boolean } = {}) {
  const decode = vi.fn(async (_source: File): Promise<CanvasSource> => {
    if (opts.failDecode) throw new Error('decode failed')
    return makeSource(opts.srcW ?? 2000, opts.srcH ?? 1000)
  })
  const resize = vi.fn(
    async (
      _source: CanvasSource,
      _geometry: ComputeResizeOutput,
      _format: OutputFormat,
      _quality?: number,
    ): Promise<Blob> => new Blob(['resized'], { type: 'image/png' }),
  )
  return { adapter: { decode, resize }, decode, resize }
}

/** Adapter whose decode is gated so tests can observe sequential execution. */
function makeGatedAdapter() {
  const gates: Array<() => void> = []
  const decode = vi.fn(
    (_source: File) =>
      new Promise<CanvasSource>((resolve) => {
        gates.push(() => resolve(makeSource(2000, 1000)))
      }),
  )
  const resize = vi.fn(
    async (
      _source: CanvasSource,
      _geometry: ComputeResizeOutput,
      _format: OutputFormat,
      _quality?: number,
    ): Promise<Blob> => new Blob(['resized'], { type: 'image/png' }),
  )
  return { adapter: { decode, resize }, decode, resize, gates }
}

describe('useResizer batch state', () => {
  it('starts idle and moves to ready when files are added', () => {
    // GIVEN a fresh hook with default config
    const { result } = renderHook(() => useResizer({ adapter: makeAdapter().adapter }))

    expect(result.current.phase).toBe('idle')
    expect(result.current.progress).toEqual({ current: 0, total: 0 })
    expect(result.current.config).toEqual(DEFAULT_CONFIG)

    // WHEN two files are added
    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png')])
    })

    // THEN files are pending entries with previews and the phase is ready
    expect(result.current.files).toHaveLength(2)
    expect(result.current.files[0]).toMatchObject({
      status: 'pending',
      preview: expect.stringMatching(/^blob:/),
    })
    expect(result.current.files[0].id).not.toBe(result.current.files[1].id)
    expect(result.current.phase).toBe('ready')
    expect(result.current.progress).toEqual({ current: 0, total: 2 })
    expect(result.current.error).toBeNull()
  })

  it('processes files one at a time in queue order to done', async () => {
    // GIVEN a gated adapter and three queued files
    const { adapter, decode, gates } = makeGatedAdapter()
    const { result } = renderHook(() => useResizer({ adapter }))

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png'), pngFile('c.png')])
    })
    act(() => {
      void result.current.process()
    })

    // WHEN the queue starts, only the first file decodes
    expect(result.current.phase).toBe('processing')
    expect(result.current.files[0].status).toBe('processing')
    expect(decode).toHaveBeenCalledTimes(1)

    // THEN each completed file advances the queue to the next
    await act(async () => {
      gates[0]()
    })
    await waitFor(() => expect(result.current.files[0].status).toBe('done'))
    expect(result.current.files[1].status).toBe('processing')
    expect(decode).toHaveBeenCalledTimes(2)

    await act(async () => {
      gates[1]()
    })
    await act(async () => {
      gates[2]()
    })
    await waitFor(() => expect(result.current.phase).toBe('done'))

    // AND all files finish in order with resized filenames and full progress
    expect(result.current.files.map((file) => file.status)).toEqual(['done', 'done', 'done'])
    expect(decode.mock.calls.map((call) => call[0].name)).toEqual(['a.png', 'b.png', 'c.png'])
    expect(result.current.files[0].result?.filename).toBe('a-800x600.png')
    expect(result.current.files[2].result?.filename).toBe('c-800x600.png')
    expect(result.current.progress).toEqual({ current: 3, total: 3 })
    // Fit 2000×1000 → 800×600: 800×400 drawn centered (drawY 100), PNG output
    expect(adapter.resize.mock.calls[0][1]).toMatchObject({
      mode: 'fit',
      canvasW: 800,
      canvasH: 600,
      drawX: 0,
      drawY: 100,
    })
    expect(adapter.resize.mock.calls[0][2]).toBe('png')
  })

  it('aborts mid-queue keeping completed files', async () => {
    // GIVEN three files with the second in flight
    const { adapter, decode, gates } = makeGatedAdapter()
    const { result } = renderHook(() => useResizer({ adapter }))

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png'), pngFile('c.png')])
    })
    act(() => {
      void result.current.process()
    })
    await act(async () => {
      gates[0]()
    })
    await waitFor(() => expect(result.current.files[0].status).toBe('done'))

    // WHEN the user aborts and the in-flight file completes
    act(() => {
      result.current.abort()
    })
    await act(async () => {
      gates[1]()
    })

    // THEN completed files stay done, the tail stays pending, and no more decode runs
    await waitFor(() => expect(result.current.phase).toBe('ready'))
    expect(result.current.files[0].status).toBe('done')
    expect(result.current.files[1].status).toBe('done')
    expect(result.current.files[2].status).toBe('pending')
    expect(result.current.progress).toEqual({ current: 2, total: 3 })
    expect(decode).toHaveBeenCalledTimes(2)
  })

  it('resetForConfigChange clears results but keeps files', async () => {
    // GIVEN a completed batch
    const { result } = renderHook(() => useResizer({ adapter: makeAdapter().adapter }))
    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png')])
    })
    act(() => {
      void result.current.process()
    })
    await waitFor(() => expect(result.current.phase).toBe('done'))
    expect(result.current.files.every((file) => file.status === 'done')).toBe(true)

    // WHEN results are reset for a config change
    act(() => {
      result.current.resetForConfigChange()
    })

    // THEN results are cleared but the files remain
    expect(result.current.files).toHaveLength(2)
    expect(
      result.current.files.every((file) => file.status === 'pending' && file.result === undefined),
    ).toBe(true)
    expect(result.current.phase).toBe('ready')
    expect(result.current.progress).toEqual({ current: 0, total: 2 })
  })

  it('resetForConfigChange is a no-op while processing', async () => {
    // GIVEN a queue mid-flight with the first file already done
    const { adapter, gates } = makeGatedAdapter()
    const { result } = renderHook(() => useResizer({ adapter }))
    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png')])
    })
    act(() => {
      void result.current.process()
    })
    await act(async () => {
      gates[0]()
    })
    await waitFor(() => expect(result.current.files[0].status).toBe('done'))

    // WHEN reset is attempted during processing
    act(() => {
      result.current.resetForConfigChange()
    })

    // THEN nothing is reset — the done result survives
    expect(result.current.files[0].status).toBe('done')
    expect(result.current.files[1].status).toBe('processing')
  })

  it('rejects a lone HEIC file with the converter redirect message', () => {
    // GIVEN a hook and a single HEIC drop
    const { result } = renderHook(() => useResizer({ adapter: makeAdapter().adapter }))

    // WHEN the HEIC file is added
    act(() => {
      result.current.addFiles([heicFile()])
    })

    // THEN nothing enters the queue and the redirect message is shown
    expect(result.current.files).toHaveLength(0)
    expect(result.current.error).toBe(HEIC_REJECT_MESSAGE)
    expect(result.current.phase).toBe('idle')
  })

  it('keeps supported files and reports skipped HEIC in a mixed drop', () => {
    // GIVEN a drop containing PNG, HEIC, and PNG
    const { result } = renderHook(() => useResizer({ adapter: makeAdapter().adapter }))

    // WHEN the drop is processed
    act(() => {
      result.current.addFiles([pngFile('a.png'), heicFile(), pngFile('b.png')])
    })

    // THEN supported files enter the queue and the HEIC message is shown
    expect(result.current.files).toHaveLength(2)
    expect(result.current.files.map((file) => file.file.name)).toEqual(['a.png', 'b.png'])
    expect(result.current.error).toBe(HEIC_REJECT_MESSAGE)
    expect(result.current.phase).toBe('ready')
  })

  it('accepts only the first 10 files of an oversized drop', () => {
    // GIVEN 12 valid files
    const { result } = renderHook(() => useResizer({ adapter: makeAdapter().adapter }))
    const twelve = Array.from({ length: 12 }, (_, i) => pngFile(`f${i}.png`))

    // WHEN dropped
    act(() => {
      result.current.addFiles(twelve)
    })

    // THEN only the first 10 are accepted and the batch-limit message is shown
    expect(result.current.files).toHaveLength(10)
    expect(result.current.error).toBe(BATCH_LIMIT_MESSAGE)
    expect(result.current.phase).toBe('ready')
  })

  it('flags upscaled results when the source is smaller than the target', async () => {
    // GIVEN a 100×100 source and default 800×600 target
    const { adapter } = makeAdapter({ srcW: 100, srcH: 100 })
    const { result } = renderHook(() => useResizer({ adapter }))

    // WHEN processed in Fit mode
    act(() => {
      result.current.addFiles([pngFile('small.png')])
    })
    act(() => {
      void result.current.process()
    })
    await waitFor(() => expect(result.current.files[0].status).toBe('done'))

    // THEN the result is flagged upscaled with the target canvas size
    expect(result.current.files[0].result).toMatchObject({
      upscaled: true,
      width: 800,
      height: 600,
      filename: 'small-800x600.png',
    })
  })

  it('marks a failing file as error and finishes the queue', async () => {
    // GIVEN an adapter whose decode always fails
    const { adapter } = makeAdapter({ failDecode: true })
    const { result } = renderHook(() => useResizer({ adapter }))

    // WHEN the file is processed
    act(() => {
      result.current.addFiles([pngFile('broken.png')])
    })
    act(() => {
      void result.current.process()
    })
    await waitFor(() => expect(result.current.files[0].status).toBe('error'))

    // THEN the file carries the failure and the queue completes
    expect(result.current.files[0].error).toMatch(/decode failed/)
    expect(result.current.phase).toBe('done')
    expect(result.current.progress).toEqual({ current: 1, total: 1 })
  })

  it('removes a file by index and clearAll resets to idle', () => {
    const { result } = renderHook(() => useResizer({ adapter: makeAdapter().adapter }))

    act(() => {
      result.current.addFiles([pngFile('a.png'), pngFile('b.png')])
    })
    act(() => {
      result.current.removeFile(0)
    })
    expect(result.current.files).toHaveLength(1)
    expect(result.current.files[0].file.name).toBe('b.png')

    act(() => {
      result.current.clearAll()
    })
    expect(result.current.files).toHaveLength(0)
    expect(result.current.phase).toBe('idle')
    expect(result.current.error).toBeNull()
  })

  it('applies config changes to the shared config', () => {
    const { result } = renderHook(() => useResizer({ adapter: makeAdapter().adapter }))

    act(() => {
      result.current.setMode('cover')
      result.current.setDimensions(400, 300)
      result.current.setFormat('jpeg')
      result.current.setQuality(0.5)
    })

    expect(result.current.config).toEqual({
      mode: 'cover',
      width: 400,
      height: 300,
      format: 'jpeg',
      quality: 0.5,
    })
  })
})
