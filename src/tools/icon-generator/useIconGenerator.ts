import { useCallback, useRef, useState } from 'react'
import type { IconCanvasAdapter } from './core/canvas'
import { buildIco } from './core/ico'
import {
  FAVICON_FILENAME,
  FAVICON_SIZES,
  generateFilename,
  ICON_SIZES,
  type IconGenerationResult,
  type IconResult,
} from './core/pure'
import { assertLimits } from '../image-converter/core/limits'
import { detectFormat } from '../image-converter/core/pure'
import { convertHeic } from '../image-converter/core/heic'

export type Phase = 'idle' | 'processing' | 'done' | 'error'

export interface IconGeneratorState {
  phase: Phase
  file: File | null
  result: IconGenerationResult | null
  sourceAspectRatio: 'square' | 'landscape' | 'portrait' | null
  upscaleWarning: boolean
  error: string | null
}

const initialState: IconGeneratorState = {
  phase: 'idle',
  file: null,
  result: null,
  sourceAspectRatio: null,
  upscaleWarning: false,
  error: null,
}

/** Clean up object URLs to avoid memory leaks. */
function revokeResultUrls(result: IconGenerationResult): void {
  for (const png of result.pngs) {
    URL.revokeObjectURL(URL.createObjectURL(png.blob))
  }
  URL.revokeObjectURL(URL.createObjectURL(result.favicon.blob))
}

export function useIconGenerator(adapter: IconCanvasAdapter) {
  const [state, setState] = useState<IconGeneratorState>(initialState)
  const abortRef = useRef<AbortController | null>(null)

  const process = useCallback(
    async (file: File) => {
      // Reset any previous state and create a fresh abort controller.
      if (state.result) revokeResultUrls(state.result)
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      setState({
        phase: 'processing',
        file,
        result: null,
        sourceAspectRatio: null,
        upscaleWarning: false,
        error: null,
      })

      try {
        // 1. Limits check
        assertLimits(file)

        // 2. Format detection
        const format = detectFormat(file)
        const supported = new Set(['png', 'jpeg', 'webp', 'avif', 'heic'])
        if (!supported.has(format)) {
          throw new Error(`unsupported format: ${format}`)
        }

        controller.signal.throwIfAborted()

        // 3. HEIC pre-processing → PNG blob
        const normalized: Blob = format === 'heic' ? await convertHeic(file) : file

        controller.signal.throwIfAborted()

        // 4. Decode
        const img = await adapter.decode(normalized)
        const { naturalWidth: w, naturalHeight: h } = img

        controller.signal.throwIfAborted()

        // 5. Aspect ratio
        let aspectRatio: IconGeneratorState['sourceAspectRatio'] = 'square'
        if (w > h) aspectRatio = 'landscape'
        else if (h > w) aspectRatio = 'portrait'
        const cropped = w !== h

        // 6. Upscale warning
        const upscaleWarning = Math.max(w, h) < 1024

        // 7. Center-crop to square
        const imageData = await adapter.cropToSquare(img)

        controller.signal.throwIfAborted()

        // 8. Resize to each icon size
        const pngs: IconResult[] = []
        const faviconPngs: { size: number; png: Blob }[] = []

        for (const size of ICON_SIZES) {
          controller.signal.throwIfAborted()
          const pngBlob = await adapter.resizeTo(imageData, size)
          const filename = generateFilename(file.name, size)
          pngs.push({ size, filename, blob: pngBlob })

          if ((FAVICON_SIZES as readonly number[]).includes(size)) {
            const buf = await pngBlob.arrayBuffer()
            faviconPngs.push({ size, png: new Blob([buf]) })
          }
        }

        controller.signal.throwIfAborted()

        // 9. Build favicon.ico with actual PNG bytes
        const faviconEntries: { width: number; height: number; png: Uint8Array }[] = []
        for (const entry of faviconPngs) {
          const buf = await entry.png.arrayBuffer()
          faviconEntries.push({ width: entry.size, height: entry.size, png: new Uint8Array(buf) })
        }
        const icoBytes = buildIco(faviconEntries)
        const faviconBlob = new Blob([icoBytes as BlobPart], { type: 'image/x-icon' })

        const result: IconGenerationResult = {
          pngs,
          favicon: {
            size: 0,
            filename: FAVICON_FILENAME,
            blob: faviconBlob,
          },
          cropped,
          upscaled: upscaleWarning,
          originalWidth: w,
          originalHeight: h,
        }

        setState({
          phase: 'done',
          file,
          result,
          sourceAspectRatio: aspectRatio,
          upscaleWarning,
          error: null,
        })
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
        setState({
          phase: 'error',
          file,
          result: null,
          sourceAspectRatio: null,
          upscaleWarning: false,
          error: err instanceof Error ? err.message : 'unknown error',
        })
      }
    },
    [adapter, state.result],
  )

  const reset = useCallback(() => {
    abortRef.current?.abort()
    if (state.result) revokeResultUrls(state.result)
    setState(initialState)
  }, [state.result])

  return { state, process, reset }
}
