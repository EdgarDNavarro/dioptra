import { describe, expect, it } from 'vitest'
import type { ComputeResizeOutput, ResizeMode } from './pure'
import {
  DIMENSION_PRESETS,
  MAX_DIMENSION,
  MIN_DIMENSION,
  computeResize,
  generateResizedFilename,
  validateDimensions,
} from './pure'

describe('computeResize — Fit', () => {
  it('scales 2000×1000 to 800×400 centered within 800×600', () => {
    // GIVEN a 2000×1000 source and target 800×600
    // WHEN Fit mode is applied
    // THEN the image scales to 800×400 centered within 800×600
    expect(computeResize({ srcW: 2000, srcH: 1000, targetW: 800, targetH: 600, mode: 'fit' })).toEqual(
      output('fit', 800, 600, 0, 100, 800, 400),
    )
  })

  it('letterboxes a portrait 1000×2000 source inside 800×600', () => {
    // GIVEN a 1000×2000 portrait source and target 800×600 (spec: portrait to landscape)
    // WHEN Fit mode is applied
    // THEN the image fits within 800×600 centered with letterbox
    expect(computeResize({ srcW: 1000, srcH: 2000, targetW: 800, targetH: 600, mode: 'fit' })).toEqual(
      output('fit', 800, 600, 250, 0, 300, 600),
    )
  })

  it('draws edge-to-edge when source and target share an aspect ratio', () => {
    // GIVEN an 800×600 source and target 400×300 (same aspect ratio)
    // WHEN Fit mode is applied
    // THEN the image fills the canvas exactly with no letterbox
    expect(computeResize({ srcW: 800, srcH: 600, targetW: 400, targetH: 300, mode: 'fit' })).toEqual(
      output('fit', 400, 300, 0, 0, 400, 300),
    )
  })
})

describe('computeResize — Cover', () => {
  it('scales 2000×1000 to cover 800×600, center-cropping to exactly 800×600', () => {
    // GIVEN a 2000×1000 source and target 800×600
    // WHEN Cover mode is applied
    // THEN the image scales to cover 800×600 and center-crops excess (−200, 0)
    expect(
      computeResize({ srcW: 2000, srcH: 1000, targetW: 800, targetH: 600, mode: 'cover' }),
    ).toEqual(output('cover', 800, 600, -200, 0, 1200, 600))
  })

  it('produces exactly 100×100 from a 1×1 source (upscaled)', () => {
    // GIVEN a 1×1 source and target 100×100 (spec: 1×1 source)
    // WHEN Cover mode is applied
    // THEN the result is exactly 100×100 and flagged as upscaled
    expect(computeResize({ srcW: 1, srcH: 1, targetW: 100, targetH: 100, mode: 'cover' })).toEqual(
      output('cover', 100, 100, 0, 0, 100, 100, true),
    )
  })
})

describe('computeResize — Stretch', () => {
  it('stretches 2000×1000 to exactly 800×600 ignoring aspect ratio', () => {
    // GIVEN a 2000×1000 source and target 800×600
    // WHEN Stretch mode is applied
    // THEN the image is stretched to 800×600 ignoring aspect ratio
    expect(
      computeResize({ srcW: 2000, srcH: 1000, targetW: 800, targetH: 600, mode: 'stretch' }),
    ).toEqual(output('stretch', 800, 600, 0, 0, 800, 600))
  })
})

describe('computeResize — Width-only', () => {
  it('keeps height proportional: 2000×1000 at width 800 → 800×400', () => {
    // GIVEN a 2000×1000 source and fixed width 800
    // WHEN Width-only mode is applied
    // THEN the result is 800×400 (height proportional)
    expect(computeResize({ srcW: 2000, srcH: 1000, targetW: 800, mode: 'width-only' })).toEqual(
      output('width-only', 800, 400, 0, 0, 800, 400),
    )
  })

  it('flags an upscale when the source is smaller than the computed draw', () => {
    // GIVEN a 100×100 source and fixed width 800
    // WHEN Width-only mode is applied
    // THEN the draw is upscaled and flagged
    expect(computeResize({ srcW: 100, srcH: 100, targetW: 800, mode: 'width-only' })).toEqual(
      output('width-only', 800, 800, 0, 0, 800, 800, true),
    )
  })
})

describe('computeResize — Height-only', () => {
  it('keeps width proportional: 2000×1000 at height 600 → 1200×600', () => {
    // GIVEN a 2000×1000 source and fixed height 600
    // WHEN Height-only mode is applied
    // THEN the result is 1200×600 (width proportional)
    expect(computeResize({ srcW: 2000, srcH: 1000, targetH: 600, mode: 'height-only' })).toEqual(
      output('height-only', 1200, 600, 0, 0, 1200, 600),
    )
  })
})

describe('computeResize — limits and upscale detection', () => {
  it('accepts the 16384×16384 maximum target', () => {
    // GIVEN any valid source and target 16384×16384 (spec: 16384×16384 target)
    // WHEN processed
    // THEN the result is accepted (within limit)
    const geometry = computeResize({
      srcW: 2000,
      srcH: 1000,
      targetW: MAX_DIMENSION,
      targetH: MAX_DIMENSION,
      mode: 'cover',
    })
    expect(geometry.canvasW).toBe(MAX_DIMENSION)
    expect(geometry.canvasH).toBe(MAX_DIMENSION)
  })

  it('flags upscaling when the target exceeds the source (fit 100×100 → 800×600)', () => {
    // GIVEN a 100×100 source and target 800×600 (spec: upscale warning)
    // WHEN Fit mode is applied
    // THEN the draw is upscaled and flagged
    const geometry = computeResize({ srcW: 100, srcH: 100, targetW: 800, targetH: 600, mode: 'fit' })
    expect(geometry.drawW).toBe(600)
    expect(geometry.drawH).toBe(600)
    expect(geometry.upscaled).toBe(true)
  })

  it('does not flag a pure downscale', () => {
    const geometry = computeResize({ srcW: 4000, srcH: 3000, targetW: 800, targetH: 600, mode: 'fit' })
    expect(geometry.upscaled).toBe(false)
  })

  it('throws when the dimension required by the mode is missing', () => {
    expect(() => computeResize({ srcW: 100, srcH: 100, targetH: 100, mode: 'width-only' })).toThrow(
      /target dimension/,
    )
  })
})

describe('validateDimensions', () => {
  it('accepts positive integers within 1..16384', () => {
    expect(validateDimensions(MIN_DIMENSION, MIN_DIMENSION)).toBe(true)
    expect(validateDimensions(800, 600)).toBe(true)
    expect(validateDimensions(MAX_DIMENSION, MAX_DIMENSION)).toBe(true)
  })

  it('rejects 0 and negative values', () => {
    expect(validateDimensions(0, 600)).toBe(false)
    expect(validateDimensions(800, 0)).toBe(false)
    expect(validateDimensions(-5, 600)).toBe(false)
  })

  it('rejects values above the 16384 limit', () => {
    expect(validateDimensions(17000, 600)).toBe(false)
    expect(validateDimensions(800, 17000)).toBe(false)
  })

  it('rejects non-integers and NaN (empty input coerces to NaN)', () => {
    expect(validateDimensions(NaN, 600)).toBe(false)
    expect(validateDimensions(10.5, 600)).toBe(false)
    expect(validateDimensions(800, 12.5)).toBe(false)
  })
})

describe('DIMENSION_PRESETS', () => {
  it('lists the six presets from 1920×1080 down to 100×100', () => {
    expect(DIMENSION_PRESETS).toEqual([
      { label: '1920×1080', w: 1920, h: 1080 },
      { label: '1280×720', w: 1280, h: 720 },
      { label: '800×600', w: 800, h: 600 },
      { label: '400×300', w: 400, h: 300 },
      { label: '200×200', w: 200, h: 200 },
      { label: '100×100', w: 100, h: 100 },
    ])
  })
})

describe('generateResizedFilename', () => {
  it('inserts the dimensions before the extension: photo.png → photo-800x600.png', () => {
    expect(generateResizedFilename('photo.png', 800, 600)).toBe('photo-800x600.png')
  })

  it('preserves the original extension and its case', () => {
    expect(generateResizedFilename('holiday.PNG', 400, 300)).toBe('holiday-400x300.PNG')
  })

  it('only inserts before the last extension', () => {
    expect(generateResizedFilename('archive.backup.jpg', 200, 200)).toBe('archive.backup-200x200.jpg')
  })

  it('appends the suffix when the name has no extension', () => {
    expect(generateResizedFilename('holiday', 100, 100)).toBe('holiday-100x100')
  })
})

function output(
  mode: ResizeMode,
  canvasW: number,
  canvasH: number,
  drawX: number,
  drawY: number,
  drawW: number,
  drawH: number,
  upscaled = false,
): ComputeResizeOutput {
  return { mode, canvasW, canvasH, drawX, drawY, drawW, drawH, upscaled }
}
