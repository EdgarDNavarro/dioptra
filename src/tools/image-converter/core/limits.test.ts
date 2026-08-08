import { describe, expect, it } from 'vitest'
import {
  MAX_BATCH_FILES,
  MAX_BATCH_SIZE,
  MAX_DIMENSION,
  MAX_FILE_SIZE,
  WARN_DIMENSION,
  assertBatchLimits,
  assertLimits,
  checkDimensions,
  LimitError,
} from './limits'

function fileOfSize(size: number, name = 'big.png'): File {
  const file = new File([new Uint8Array(0)], name, { type: 'image/png' })
  Object.defineProperty(file, 'size', { value: size, configurable: true })
  return file
}

describe('assertLimits', () => {
  it('accepts a file at exactly the 50 MB limit', () => {
    expect(() => assertLimits(fileOfSize(MAX_FILE_SIZE))).not.toThrow()
  })

  it('rejects a file above 50 MB with the spec error message', () => {
    expect(() => assertLimits(fileOfSize(MAX_FILE_SIZE + 1))).toThrow('file exceeds 50 MB limit')
  })

  it('rejects a 60 MB file', () => {
    expect(() => assertLimits(fileOfSize(60 * 1024 * 1024))).toThrow(LimitError)
  })

  it('throws LimitError instances that are real Errors', () => {
    try {
      assertLimits(fileOfSize(MAX_FILE_SIZE + 1))
    } catch (error) {
      expect(error).toBeInstanceOf(Error)
      expect((error as LimitError).name).toBe('LimitError')
    }
  })
})

describe('checkDimensions', () => {
  it('accepts dimensions at exactly 16384px per side', () => {
    expect(checkDimensions(MAX_DIMENSION, MAX_DIMENSION)).toEqual({ ok: true, warn: true })
  })

  it('blocks a side over 16384px with the spec error message', () => {
    expect(checkDimensions(20000, 1000)).toEqual({
      ok: false,
      error: 'dimension exceeds 16384px limit',
    })
    expect(checkDimensions(1000, 16385)).toEqual({
      ok: false,
      error: 'dimension exceeds 16384px limit',
    })
  })

  it('warns above 8192px without blocking', () => {
    expect(checkDimensions(WARN_DIMENSION + 1, 1000)).toEqual({ ok: true, warn: true })
  })

  it('passes small images without a warning', () => {
    expect(checkDimensions(800, 600)).toEqual({ ok: true, warn: false })
  })
})

describe('assertBatchLimits', () => {
  it('accepts 10 small files', () => {
    const files = Array.from({ length: MAX_BATCH_FILES }, () => fileOfSize(1024, 'a.png'))
    expect(() => assertBatchLimits(files)).not.toThrow()
  })

  it('rejects more than 10 files', () => {
    const files = Array.from({ length: MAX_BATCH_FILES + 1 }, () => fileOfSize(1024, 'b.png'))
    expect(() => assertBatchLimits(files)).toThrow('batch exceeds 10 file limit')
  })

  it('rejects a batch over 200 MB total even with few files', () => {
    const files = [fileOfSize(MAX_BATCH_SIZE + 1, 'huge.bin')]
    expect(() => assertBatchLimits(files)).toThrow('batch exceeds 200 MB total limit')
  })

  it('accepts a batch at exactly 200 MB total', () => {
    const files = [fileOfSize(MAX_BATCH_SIZE, 'exact.bin')]
    expect(() => assertBatchLimits(files)).not.toThrow()
  })
})
