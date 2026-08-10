import { hasAlphaFromCanvas } from '../../image-converter/core/canvas'
import type { CanvasSource } from '../../image-converter/core/canvas'
import { FORMAT_MIME } from './pure'
import type { ComputeResizeOutput, OutputFormat } from './pure'

/**
 * Canvas boundary for the resizer (design AD2): a narrow decode + resize
 * seam so tests inject a fake adapter and never touch a real canvas. The
 * resizer has no alpha prompt, so unlike the converter's adapter there is no
 * encode-with-background step — the white fill is a fixed Fit+JPEG rule.
 */
export interface ResizeCanvasAdapter {
  decode(source: Blob): Promise<CanvasSource>
  resize(
    source: CanvasSource,
    geometry: ComputeResizeOutput,
    format: OutputFormat,
    quality?: number,
  ): Promise<Blob>
}

export class BrowserCanvasAdapter implements ResizeCanvasAdapter {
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

  async resize(
    source: CanvasSource,
    geometry: ComputeResizeOutput,
    format: OutputFormat,
    quality?: number,
  ): Promise<Blob> {
    const { canvasW, canvasH, drawX, drawY, drawW, drawH, mode } = geometry
    const output = document.createElement('canvas')
    output.width = canvasW
    output.height = canvasH
    const ctx = output.getContext('2d')
    if (!ctx) throw new Error('canvas 2d context unavailable')

    if (format === 'jpeg' && mode === 'fit') {
      // JPEG has no alpha channel; without a fill, transparent letterbox areas
      // would encode as black. Fill white before drawing (design AD7). The fill
      // is invisible when Fit leaves no letterbox.
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvasW, canvasH)
    }

    ctx.drawImage(source.canvas, drawX, drawY, drawW, drawH)

    return new Promise((resolve, reject) => {
      output.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('could not encode image'))
        },
        FORMAT_MIME[format],
        quality,
      )
    })
  }
}
