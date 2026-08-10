/**
 * Icon-generator canvas boundary.
 *
 * Depends on the same adapter-injection pattern as image-converter: tests
 * inject a fake adapter so jsdom never needs a real canvas. The browser
 * implementation composes createImageBitmap for decode and uses offscreen
 * canvases for center-crop + per-size resize.
 */

export interface IconCanvasAdapter {
  /** Decode a Blob into a decoded image element. */
  decode(blob: Blob): Promise<HTMLImageElement>
  /** Center-crop a (possibly non-square) image to square ImageData. */
  cropToSquare(img: HTMLImageElement): Promise<ImageData>
  /** Resize square ImageData to `size × size` and encode as PNG Blob. */
  resizeTo(source: ImageData, size: number): Promise<Blob>
}

/**
 * Load an HTMLImageElement from an object URL created from the Blob.
 *
 * This is the same pattern used by image-converter tests to avoid needing
 * createImageBitmap in jsdom.
 */
async function imageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob)
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('failed to decode image'))
    }
    img.src = url
  })
}

export class BrowserIconCanvasAdapter implements IconCanvasAdapter {
  async decode(blob: Blob): Promise<HTMLImageElement> {
    return imageFromBlob(blob)
  }

  async cropToSquare(img: HTMLImageElement): Promise<ImageData> {
    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = side
    canvas.height = side
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas 2d context unavailable')

    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2
    ctx.drawImage(img, sx, sy, side, side, 0, 0, side, side)
    return ctx.getImageData(0, 0, side, side)
  }

  async resizeTo(source: ImageData, size: number): Promise<Blob> {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas 2d context unavailable')

    // Put the source ImageData into a temporary canvas so drawImage can use it.
    const tmp = document.createElement('canvas')
    tmp.width = source.width
    tmp.height = source.height
    const tmpCtx = tmp.getContext('2d')
    if (!tmpCtx) throw new Error('canvas 2d context unavailable')
    tmpCtx.putImageData(source, 0, 0)

    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(tmp, 0, 0, size, size)

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error('could not encode PNG'))
        },
        'image/png',
      )
    })
  }
}
