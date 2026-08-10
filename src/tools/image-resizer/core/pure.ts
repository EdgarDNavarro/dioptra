/**
 * Pure geometry core for the image resizer. No canvas, DOM, or adapter
 * dependencies — every resize decision is computable from numbers alone, so
 * the five spec scenarios unit-test directly (design AD1).
 */

export const MAX_DIMENSION = 16384
export const MIN_DIMENSION = 1

export type ResizeMode = 'fit' | 'cover' | 'stretch' | 'width-only' | 'height-only'

export type OutputFormat = 'png' | 'jpeg'

export const FORMAT_MIME: Record<OutputFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
}

export interface DimensionPreset {
  label: string
  w: number
  h: number
}

export const DIMENSION_PRESETS: readonly DimensionPreset[] = [
  { label: '1920×1080', w: 1920, h: 1080 },
  { label: '1280×720', w: 1280, h: 720 },
  { label: '800×600', w: 800, h: 600 },
  { label: '400×300', w: 400, h: 300 },
  { label: '200×200', w: 200, h: 200 },
  { label: '100×100', w: 100, h: 100 },
]

export interface ComputeResizeInput {
  srcW: number
  srcH: number
  /** Target width; ignored by height-only mode. */
  targetW?: number
  /** Target height; ignored by width-only mode. */
  targetH?: number
  mode: ResizeMode
}

export interface ComputeResizeOutput {
  mode: ResizeMode
  /** Canvas size to create. */
  canvasW: number
  canvasH: number
  /** Destination rect for the single drawImage (negative offsets crop). */
  drawX: number
  drawY: number
  drawW: number
  drawH: number
  /** True when any draw dimension exceeds the source (design AD3). */
  upscaled: boolean
}

export interface ResizeParams {
  width: number
  height: number
  mode: ResizeMode
  format: OutputFormat
  /** 0..1; only meaningful for JPEG output. */
  quality?: number
}

export interface ResizeResult {
  blob: Blob
  filename: string
  /** Actual output width of the resized image. */
  width: number
  /** Actual output height of the resized image. */
  height: number
  upscaled: boolean
}

/** Valid when both dimensions are positive integers within 1..16384. */
export function validateDimensions(width: number, height: number): boolean {
  return (
    Number.isInteger(width) &&
    Number.isInteger(height) &&
    width >= MIN_DIMENSION &&
    width <= MAX_DIMENSION &&
    height >= MIN_DIMENSION &&
    height <= MAX_DIMENSION
  )
}

/** `photo.png` → `photo-800x600.png` (base + `-{w}x{h}.{ext}`). */
export function generateResizedFilename(original: string, width: number, height: number): string {
  const dot = original.lastIndexOf('.')
  const base = dot > 0 ? original.slice(0, dot) : original
  const extension = dot > 0 ? original.slice(dot) : ''
  return `${base}-${width}x${height}${extension}`
}

function requireTarget(value: number | undefined, mode: ResizeMode): number {
  if (value === undefined || !Number.isInteger(value) || value < MIN_DIMENSION) {
    throw new Error(
      `mode ${mode} requires a target dimension within ${MIN_DIMENSION}..${MAX_DIMENSION}`,
    )
  }
  return value
}

function toOutput(
  mode: ResizeMode,
  canvasW: number,
  canvasH: number,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  srcW: number,
  srcH: number,
): ComputeResizeOutput {
  return {
    mode,
    canvasW,
    canvasH,
    drawX,
    drawY,
    drawW,
    drawH,
    upscaled: drawW > srcW || drawH > srcH,
  }
}

/**
 * Compute the single-drawImage geometry for a resize. Fit/cover/stretch draw
 * into the exact target canvas (fit letterboxes, cover crops); width-only and
 * height-only keep the other side proportional. Returns rounded integers so
 * the result feeds canvas APIs directly.
 */
export function computeResize(input: ComputeResizeInput): ComputeResizeOutput {
  const { srcW, srcH, mode } = input

  if (mode === 'width-only') {
    const canvasW = requireTarget(input.targetW, mode)
    const drawH = Math.round(srcH * (canvasW / srcW))
    return toOutput(mode, canvasW, drawH, 0, 0, canvasW, drawH, srcW, srcH)
  }

  if (mode === 'height-only') {
    const canvasH = requireTarget(input.targetH, mode)
    const drawW = Math.round(srcW * (canvasH / srcH))
    return toOutput(mode, drawW, canvasH, 0, 0, drawW, canvasH, srcW, srcH)
  }

  const targetW = requireTarget(input.targetW, mode)
  const targetH = requireTarget(input.targetH, mode)

  if (mode === 'stretch') {
    return toOutput(mode, targetW, targetH, 0, 0, targetW, targetH, srcW, srcH)
  }

  const scale =
    mode === 'fit'
      ? Math.min(targetW / srcW, targetH / srcH)
      : Math.max(targetW / srcW, targetH / srcH)
  const drawW = Math.round(srcW * scale)
  const drawH = Math.round(srcH * scale)
  const drawX = Math.round((targetW - drawW) / 2)
  const drawY = Math.round((targetH - drawH) / 2)
  return toOutput(mode, targetW, targetH, drawX, drawY, drawW, drawH, srcW, srcH)
}
