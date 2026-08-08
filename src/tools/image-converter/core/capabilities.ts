/**
 * Capability probes for the converter. AVIF encoding is a browser feature
 * flag: `toBlob('image/avif')` either produces an AVIF blob, falls back to
 * another encoder type, or fails. Environments that never invoke the
 * callback (jsdom without the canvas package) leave the promise pending;
 * tests stub this module for determinism.
 */
export function detectAvifSupport(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof HTMLCanvasElement === 'undefined' || typeof document === 'undefined') {
      resolve(false)
      return
    }
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 1
      canvas.height = 1
      canvas.toBlob(
        (blob) => {
          resolve(blob !== null && blob.type === 'image/avif')
        },
        'image/avif',
        1,
      )
    } catch {
      resolve(false)
    }
  })
}
