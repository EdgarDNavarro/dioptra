import { describe, expect, it } from 'vitest'
import type { Format } from './pure'
import {
  buildEncodeOptions,
  detectFormat,
  formatSupportsAlpha,
  generateFilename,
  isSupportedInput,
  isSupportedOutput,
  SUPPORTED_OUTPUT_FORMATS,
} from './pure'

function fileOfType(type: string, name = 'photo.png'): File {
  return new File([new Uint8Array(8)], name, { type })
}

describe('detectFormat', () => {
  it('detects png from image/png', () => {
    expect(detectFormat(fileOfType('image/png'))).toBe('png')
  })

  it('detects jpeg from both image/jpeg and the image/jpg alias', () => {
    expect(detectFormat(fileOfType('image/jpeg', 'a.jpg'))).toBe('jpeg')
    expect(detectFormat(fileOfType('image/jpg', 'b.jpg'))).toBe('jpeg')
  })

  it('detects webp and avif', () => {
    expect(detectFormat(fileOfType('image/webp'))).toBe('webp')
    expect(detectFormat(fileOfType('image/avif'))).toBe('avif')
  })

  it('detects the full HEIC/HEIF family', () => {
    for (const type of ['image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence']) {
      expect(detectFormat(fileOfType(type, 'c.heic'))).toBe('heic')
    }
  })

  it('detects svg, bmp, ico and gif inputs', () => {
    expect(detectFormat(fileOfType('image/svg+xml', 'd.svg'))).toBe('svg')
    expect(detectFormat(fileOfType('image/bmp', 'e.bmp'))).toBe('bmp')
    expect(detectFormat(fileOfType('image/x-bmp', 'f.bmp'))).toBe('bmp')
    expect(detectFormat(fileOfType('image/x-icon', 'g.ico'))).toBe('ico')
    expect(detectFormat(fileOfType('image/vnd.microsoft.icon', 'h.ico'))).toBe('ico')
    expect(detectFormat(fileOfType('image/gif', 'i.gif'))).toBe('gif')
  })

  it('returns unknown for unrecognized mime types and empty type', () => {
    expect(detectFormat(fileOfType('text/plain', 'notes.txt'))).toBe('unknown')
    expect(detectFormat(fileOfType('application/octet-stream', 'blob.bin'))).toBe('unknown')
    expect(detectFormat(fileOfType('', 'no-type.png'))).toBe('unknown')
  })
})

describe('generateFilename', () => {
  it('replaces the extension with the target format, preserving the base name', () => {
    expect(generateFilename('photo.PNG', 'webp')).toBe('photo.webp')
  })

  it('swaps a mismatched extension for the target', () => {
    expect(generateFilename('photo.jpg', 'jpeg')).toBe('photo.jpeg')
  })

  it('appends the extension when the name has none', () => {
    expect(generateFilename('holiday', 'png')).toBe('holiday.png')
  })

  it('only replaces the last extension', () => {
    expect(generateFilename('archive.backup.png', 'webp')).toBe('archive.backup.webp')
  })
})

describe('buildEncodeOptions', () => {
  it('defaults jpeg quality to 0.92', () => {
    expect(buildEncodeOptions('jpeg')).toEqual({ mimeType: 'image/jpeg', quality: 0.92 })
  })

  it('defaults webp and avif quality to 0.82', () => {
    expect(buildEncodeOptions('webp')).toEqual({ mimeType: 'image/webp', quality: 0.82 })
    expect(buildEncodeOptions('avif')).toEqual({ mimeType: 'image/avif', quality: 0.82 })
  })

  it('maps png to its mime type and ignores quality entirely', () => {
    expect(buildEncodeOptions('png')).toEqual({ mimeType: 'image/png' })
    expect(buildEncodeOptions('png', 0.5)).toEqual({ mimeType: 'image/png' })
  })

  it('reflects an explicit quality of 0.5 for a lossy format', () => {
    expect(buildEncodeOptions('jpeg', 0.5).quality).toBe(0.5)
  })

  it('clamps out-of-range quality to [0, 1]', () => {
    expect(buildEncodeOptions('webp', 1.5).quality).toBe(1)
    expect(buildEncodeOptions('jpeg', -0.2).quality).toBe(0)
  })

  it('passes a background color through for alpha flattening', () => {
    expect(buildEncodeOptions('jpeg', undefined, 'red').backgroundColor).toBe('red')
  })
})

describe('format capabilities', () => {
  it('marks png, webp and avif as alpha-capable, jpeg as not', () => {
    expect(formatSupportsAlpha('png')).toBe(true)
    expect(formatSupportsAlpha('webp')).toBe(true)
    expect(formatSupportsAlpha('avif')).toBe(true)
    expect(formatSupportsAlpha('jpeg')).toBe(false)
  })

  it('marks non-output formats as alpha-incapable', () => {
    expect(formatSupportsAlpha('gif')).toBe(false)
    expect(formatSupportsAlpha('svg')).toBe(false)
    expect(formatSupportsAlpha('unknown')).toBe(false)
  })

  it('accepts exactly the four output formats from the conversion matrix', () => {
    expect(SUPPORTED_OUTPUT_FORMATS).toEqual(['png', 'jpeg', 'webp', 'avif'])
    const outputs: Format[] = ['png', 'jpeg', 'webp', 'avif']
    for (const format of outputs) {
      expect(isSupportedOutput(format)).toBe(true)
    }
  })

  it('rejects formats outside the output matrix', () => {
    const outputs: Format[] = ['gif', 'bmp', 'svg', 'ico', 'heic', 'unknown']
    for (const format of outputs) {
      expect(isSupportedOutput(format)).toBe(false)
    }
  })

  it('accepts every known input format and rejects only unknown', () => {
    const inputs: Format[] = ['png', 'jpeg', 'webp', 'avif', 'heic', 'svg', 'bmp', 'ico', 'gif']
    for (const format of inputs) {
      expect(isSupportedInput(format)).toBe(true)
    }
    expect(isSupportedInput('unknown')).toBe(false)
  })
})
