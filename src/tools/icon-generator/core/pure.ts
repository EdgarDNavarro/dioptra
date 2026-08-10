/**
 * Pure constants and helpers for the icon generator.
 *
 * Zero browser dependencies: everything here is plain data + string logic so it
 * can be unit-tested in jsdom (or node) without canvas support.
 */

/** Square PNG output sizes, ascending. */
export const ICON_SIZES = [16, 32, 48, 64, 128, 256, 512, 1024] as const

/** Sizes embedded in the multi-resolution favicon.ico (subset of ICON_SIZES). */
export const FAVICON_SIZES = [16, 32, 48] as const

export const FAVICON_FILENAME = 'favicon.ico'
export const ZIP_FILENAME = 'app-icons.zip'

export type IconSize = (typeof ICON_SIZES)[number]
export type FaviconSize = (typeof FAVICON_SIZES)[number]

/** One generated PNG output, ready to download or bundle. */
export interface IconResult {
  size: number
  filename: string
  blob: Blob
}

/** The complete output of one processing run: 8 PNGs plus the favicon. */
export interface IconGenerationResult {
  /** 8 PNGs, ascending size order (16..1024). */
  pngs: IconResult[]
  /** `image/x-icon` blob assembled from the 16/32/48 PNGs. */
  favicon: IconResult
  /** True when the source was non-square and had to be center-cropped. */
  cropped: boolean
  /** True when the source side was below 1024, so some outputs were upscaled. */
  upscaled: boolean
  originalWidth: number
  originalHeight: number
}

/**
 * Name a generated PNG from the original file's base name: `photo.png` + 512 →
 * `photo-512.png`. Mirrors `image-converter/core/pure.ts#generateFilename`.
 */
export function generateFilename(original: string, size: number): string {
  const dot = original.lastIndexOf('.')
  const base = dot > 0 ? original.slice(0, dot) : original
  return `${base}-${size}.png`
}
