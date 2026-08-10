import { describe, expect, it } from 'vitest'
import type { FaviconSize, IconGenerationResult, IconResult, IconSize } from './pure'
import {
  FAVICON_FILENAME,
  FAVICON_SIZES,
  generateFilename,
  ICON_SIZES,
  ZIP_FILENAME,
} from './pure'

describe('ICON_SIZES', () => {
  it('has 8 elements', () => {
    expect(ICON_SIZES).toHaveLength(8)
  })

  it('is strictly ascending and spans 16..1024', () => {
    for (let i = 1; i < ICON_SIZES.length; i++) {
      expect(ICON_SIZES[i]).toBeGreaterThan(ICON_SIZES[i - 1])
    }
    expect(ICON_SIZES[0]).toBe(16)
    expect(ICON_SIZES[ICON_SIZES.length - 1]).toBe(1024)
  })
})

describe('FAVICON_SIZES', () => {
  it('has exactly the 3 favicon sizes', () => {
    expect(FAVICON_SIZES).toEqual([16, 32, 48])
  })

  it('is a subset of ICON_SIZES', () => {
    for (const size of FAVICON_SIZES) {
      expect(ICON_SIZES).toContain(size)
    }
  })
})

describe('generateFilename', () => {
  it('returns {base}-{size}.png preserving the original base name', () => {
    expect(generateFilename('photo.png', 512)).toBe('photo-512.png')
  })

  it('produces icon-{size}.png for every icon size', () => {
    const expected = ICON_SIZES.map((size) => `icon-${size}.png`)
    const actual = ICON_SIZES.map((size) => generateFilename('icon.png', size))
    expect(actual).toEqual(expected)
  })

  it('drops only the last extension and handles extensionless names', () => {
    expect(generateFilename('archive.backup.png', 64)).toBe('archive.backup-64.png')
    expect(generateFilename('holiday', 16)).toBe('holiday-16.png')
  })
})

describe('filename constants', () => {
  it('exposes the favicon and zip bundle names', () => {
    expect(FAVICON_FILENAME).toBe('favicon.ico')
    expect(ZIP_FILENAME).toBe('app-icons.zip')
  })
})

describe('type shapes', () => {
  it('IconSize and FaviconSize accept only their declared values', () => {
    const iconSize: IconSize = 512
    const faviconSize: FaviconSize = 32
    expect(iconSize).toBe(512)
    expect(faviconSize).toBe(32)
  })

  it('IconResult carries size, filename and blob', () => {
    const result: IconResult = { size: 64, filename: 'icon-64.png', blob: new Blob() }
    expect(result.size).toBe(64)
    expect(result.filename).toBe('icon-64.png')
    expect(result.blob).toBeInstanceOf(Blob)
  })

  it('IconGenerationResult carries 8 ascending pngs, favicon, flags and dimensions', () => {
    const pngs: IconResult[] = ICON_SIZES.map((size) => ({
      size,
      filename: generateFilename('photo.png', size),
      blob: new Blob(),
    }))
    const favicon: IconResult = {
      size: 32,
      filename: FAVICON_FILENAME,
      blob: new Blob(['ico'], { type: 'image/x-icon' }),
    }
    const result: IconGenerationResult = {
      pngs,
      favicon,
      cropped: true,
      upscaled: false,
      originalWidth: 4000,
      originalHeight: 3000,
    }
    expect(result.pngs).toHaveLength(8)
    expect(result.pngs[0].size).toBe(16)
    expect(result.pngs[7].size).toBe(1024)
    expect(result.pngs[3].filename).toBe('photo-64.png')
    expect(result.favicon.blob.type).toBe('image/x-icon')
    expect(result.cropped).toBe(true)
    expect(result.upscaled).toBe(false)
    expect(result.originalWidth).toBe(4000)
    expect(result.originalHeight).toBe(3000)
  })
})
