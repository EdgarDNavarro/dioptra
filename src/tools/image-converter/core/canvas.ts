import type { EncodeOptions } from './pure'

export interface CanvasSource {
  canvas: HTMLCanvasElement
  width: number
  height: number
  hasAlpha: boolean
}

/**
 * Canvas boundary (design decision 1): the pipeline depends only on this
 * interface, so tests inject a fake adapter and never touch a real canvas.
 */
export interface CanvasAdapter {
  decode(source: Blob): Promise<CanvasSource>
  encode(source: CanvasSource, options: EncodeOptions): Promise<Blob>
}

const ALPHA_SCAN_BAND_HEIGHT = 64

/**
 * Detect any non-opaque pixel by scanning the canvas in horizontal bands,
 * early-exiting on the first transparent pixel. Banding bounds the
 * getImageData allocation regardless of canvas height.
 */
export function hasAlphaFromCanvas(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d')
  if (!ctx) return false
  for (let y = 0; y < canvas.height; y += ALPHA_SCAN_BAND_HEIGHT) {
    const band = ctx.getImageData(
      0,
      y,
      canvas.width,
      Math.min(ALPHA_SCAN_BAND_HEIGHT, canvas.height - y),
    )
    for (let i = 3; i < band.data.length; i += 4) {
      if (band.data[i] < 255) return true
    }
  }
  return false
}

export class BrowserCanvasAdapter implements CanvasAdapter {
  async decode(source: Blob): Promise<CanvasSource> {
    const bitmap = await createImageBitmap(source)
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas 2d context unavailable')
    ctx.drawImage(bitmap, 0, 0)
    return {
      canvas,
      width: bitmap.width,
      height: bitmap.height,
      hasAlpha: hasAlphaFromCanvas(canvas),
    }
  }

  async encode(source: CanvasSource, options: EncodeOptions): Promise<Blob> {
    let output = source.canvas
    if (options.backgroundColor) {
      // Flatten alpha by compositing the source over a solid background.
      output = document.createElement('canvas')
      output.width = source.width
      output.height = source.height
      const ctx = output.getContext('2d')
      if (ctx) {
        ctx.fillStyle = options.backgroundColor
        ctx.fillRect(0, 0, source.width, source.height)
        ctx.drawImage(source.canvas, 0, 0)
      }
    }
    const { mimeType, quality } = options
    return new Promise((resolve, reject) => {
      output.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('could not encode image'))
        },
        mimeType,
        quality,
      )
    })
  }
}
