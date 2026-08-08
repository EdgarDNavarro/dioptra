import type { CanvasAdapter } from './canvas'
import { convertHeic } from './heic'
import { LimitError, assertLimits, checkDimensions } from './limits'
import type { OutputFormat } from './pure'
import {
  buildEncodeOptions,
  detectFormat,
  formatSupportsAlpha,
  generateFilename,
  isSupportedInput,
  isSupportedOutput,
} from './pure'

export type ConversionStatus = 'done' | 'needs-background' | 'error'

export interface ConversionResult {
  status: ConversionStatus
  format: OutputFormat
  filename: string
  /** The Canvas pipeline always strips EXIF/ICC chunks (spec: Metadata Loss Warning). */
  metadataLost: boolean
  error?: string
  blob?: Blob
  width?: number
  height?: number
  hasAlpha?: boolean
}

export interface ConvertInput {
  file: File
  targetFormat: OutputFormat
  quality?: number
  backgroundColor?: string
  /** Stage hook so the UI can show decoding → encoding per file. */
  onStage?: (stage: 'decoding' | 'encoding') => void
}

/** Alpha → opaque format requires a background color; alpha-capable formats never prompt. */
export function needsBackground(format: OutputFormat, hasAlpha: boolean): boolean {
  return hasAlpha && !formatSupportsAlpha(format)
}

export type ConvertFn = (input: ConvertInput) => Promise<ConversionResult>

function errorResult(file: File, targetFormat: OutputFormat, error: string): ConversionResult {
  return {
    status: 'error',
    format: targetFormat,
    filename: generateFilename(file.name, targetFormat),
    metadataLost: false,
    error,
  }
}

/**
 * Orchestrates a single conversion: detect → limits → decode (HEIC via
 * heic2any first) → alpha check → encode. Every failure is an error RESULT,
 * never a rejection, so a corrupt file cannot crash a batch.
 */
export function createPipeline(adapter: CanvasAdapter): ConvertFn {
  return async (input): Promise<ConversionResult> => {
    const { file, targetFormat, quality, backgroundColor } = input
    const filename = generateFilename(file.name, targetFormat)
    try {
      if (!isSupportedOutput(targetFormat)) {
        return errorResult(file, targetFormat, 'unsupported output format')
      }
      if (!isSupportedInput(detectFormat(file))) {
        return errorResult(file, targetFormat, 'unsupported input format')
      }
      assertLimits(file)

      const sourceBlob = detectFormat(file) === 'heic' ? await convertHeic(file) : file
      input.onStage?.('decoding')
      const source = await adapter.decode(sourceBlob)

      const dimensions = checkDimensions(source.width, source.height)
      if (!dimensions.ok) {
        return errorResult(file, targetFormat, dimensions.error)
      }

      if (needsBackground(targetFormat, source.hasAlpha) && backgroundColor === undefined) {
        return {
          status: 'needs-background',
          format: targetFormat,
          filename,
          metadataLost: true,
          width: source.width,
          height: source.height,
          hasAlpha: source.hasAlpha,
        }
      }

      const flatten = needsBackground(targetFormat, source.hasAlpha)
      input.onStage?.('encoding')
      const blob = await adapter.encode(
        source,
        buildEncodeOptions(targetFormat, quality, flatten ? backgroundColor : undefined),
      )
      return {
        status: 'done',
        format: targetFormat,
        filename,
        metadataLost: true,
        blob,
        width: source.width,
        height: source.height,
        hasAlpha: source.hasAlpha,
      }
    } catch (error) {
      if (error instanceof LimitError) {
        return errorResult(file, targetFormat, error.message)
      }
      return errorResult(
        file,
        targetFormat,
        'could not decode image — the file may be corrupt or unsupported',
      )
    }
  }
}
