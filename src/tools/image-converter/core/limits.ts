export const MAX_FILE_SIZE = 50 * 1024 * 1024
export const MAX_DIMENSION = 16384
export const WARN_DIMENSION = 8192
export const MAX_BATCH_FILES = 10
export const MAX_BATCH_SIZE = 200 * 1024 * 1024

export class LimitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LimitError'
  }
}

/**
 * Reject a single file above 50 MB before any decode work is attempted.
 * Dimension limits are checked after decode via checkDimensions.
 */
export function assertLimits(file: Pick<File, 'size'>): void {
  if (file.size > MAX_FILE_SIZE) {
    throw new LimitError('file exceeds 50 MB limit')
  }
}

export type DimensionCheck = { ok: true; warn: boolean } | { ok: false; error: string }

/** Block a side over 16384px; warn above 8192px without blocking. */
export function checkDimensions(width: number, height: number): DimensionCheck {
  const longest = Math.max(width, height)
  if (longest > MAX_DIMENSION) {
    return { ok: false, error: 'dimension exceeds 16384px limit' }
  }
  return { ok: true, warn: longest > WARN_DIMENSION }
}

/** Reject batches over 10 files or 200 MB total before the queue starts. */
export function assertBatchLimits(files: readonly Pick<File, 'size'>[]): void {
  if (files.length > MAX_BATCH_FILES) {
    throw new LimitError('batch exceeds 10 file limit')
  }
  const total = files.reduce((sum, file) => sum + file.size, 0)
  if (total > MAX_BATCH_SIZE) {
    throw new LimitError('batch exceeds 200 MB total limit')
  }
}
