export type Format =
  | 'png'
  | 'jpeg'
  | 'webp'
  | 'avif'
  | 'heic'
  | 'svg'
  | 'bmp'
  | 'ico'
  | 'gif'
  | 'unknown'

export type OutputFormat = 'png' | 'jpeg' | 'webp' | 'avif'

export const SUPPORTED_OUTPUT_FORMATS: readonly OutputFormat[] = ['png', 'jpeg', 'webp', 'avif']

export const FORMAT_MIME: Record<OutputFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
}

/** Lossy defaults per the Quality Control requirement: JPEG 0.92, WebP/AVIF 0.82. */
export const DEFAULT_QUALITY: Record<Exclude<OutputFormat, 'png'>, number> = {
  jpeg: 0.92,
  webp: 0.82,
  avif: 0.82,
}

export interface EncodeOptions {
  mimeType: string
  /** 0..1; omitted for lossless png. */
  quality?: number
  /** Used when flattening an alpha channel onto an opaque background. */
  backgroundColor?: string
}

const MIME_TO_FORMAT: Record<string, Format> = {
  'image/png': 'png',
  'image/jpeg': 'jpeg',
  'image/jpg': 'jpeg',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/heic': 'heic',
  'image/heif': 'heic',
  'image/heic-sequence': 'heic',
  'image/heif-sequence': 'heic',
  'image/svg+xml': 'svg',
  'image/bmp': 'bmp',
  'image/x-bmp': 'bmp',
  'image/x-ms-bmp': 'bmp',
  'image/x-icon': 'ico',
  'image/vnd.microsoft.icon': 'ico',
  'image/ico': 'ico',
  'image/gif': 'gif',
}

/** Detect the input format from the file's MIME type. */
export function detectFormat(file: Pick<File, 'type'>): Format {
  return MIME_TO_FORMAT[file.type.toLowerCase()] ?? 'unknown'
}

/** Replace the last extension with the target output format's extension. */
export function generateFilename(original: string, targetFormat: OutputFormat): string {
  const dot = original.lastIndexOf('.')
  const base = dot > 0 ? original.slice(0, dot) : original
  return `${base}.${targetFormat}`
}

function clampQuality(quality: number): number {
  return Math.min(1, Math.max(0, quality))
}

/**
 * Build encode options for the target format. PNG ignores quality; lossy formats
 * default to the Quality Control matrix unless an explicit quality is given.
 */
export function buildEncodeOptions(
  format: OutputFormat,
  quality?: number,
  backgroundColor?: string,
): EncodeOptions {
  const options: EncodeOptions = { mimeType: FORMAT_MIME[format] }
  if (backgroundColor !== undefined) options.backgroundColor = backgroundColor
  if (format !== 'png') {
    options.quality = clampQuality(quality ?? DEFAULT_QUALITY[format])
  }
  return options
}

/** Formats whose encoding preserves an alpha channel. */
export function formatSupportsAlpha(format: Format): boolean {
  return format === 'png' || format === 'webp' || format === 'avif'
}

export function isSupportedOutput(format: Format): format is OutputFormat {
  return (SUPPORTED_OUTPUT_FORMATS as readonly Format[]).includes(format)
}

/** Every known format is a supported input; only unrecognized files are rejected. */
export function isSupportedInput(format: Format): boolean {
  return format !== 'unknown'
}
