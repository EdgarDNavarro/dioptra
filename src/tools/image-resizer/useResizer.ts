import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ResizeCanvasAdapter } from './core/canvas'
import {
  LimitError,
  MAX_BATCH_FILES,
  assertBatchLimits,
  assertLimits,
  checkDimensions,
} from '../image-converter/core/limits'
import { detectFormat } from '../image-converter/core/pure'
import { computeResize, generateResizedFilename } from './core/pure'
import type { OutputFormat, ResizeMode, ResizeResult } from './core/pure'

export const HEIC_REJECT_MESSAGE = 'HEIC not supported — use Image Converter'
export const BATCH_LIMIT_MESSAGE = 'Batch limit 10 files'

export type ResizePhase = 'idle' | 'ready' | 'processing' | 'done'
export type ResizeFileStatus = 'pending' | 'processing' | 'done' | 'error'

/** Shared config: every value applies to ALL files in the batch (PR2a brief). */
export interface ResizeConfig {
  mode: ResizeMode
  width: number
  height: number
  format: OutputFormat
  quality: number
}

export const DEFAULT_CONFIG: ResizeConfig = {
  mode: 'fit',
  width: 800,
  height: 600,
  format: 'png',
  quality: 1,
}

export interface ResizeFileState {
  id: string
  file: File
  preview: string
  status: ResizeFileStatus
  result?: ResizeResult
  error?: string
}

export interface UseResizerOptions {
  adapter: ResizeCanvasAdapter
}

export interface UseResizerReturn {
  files: ResizeFileState[]
  config: ResizeConfig
  phase: ResizePhase
  progress: { current: number; total: number }
  error: string | null
  setMode: (mode: ResizeMode) => void
  setDimensions: (width: number, height: number) => void
  setFormat: (format: OutputFormat) => void
  setQuality: (quality: number) => void
  addFiles: (files: File[]) => void
  removeFile: (index: number) => void
  clearAll: () => void
  process: () => Promise<void>
  abort: () => void
  resetForConfigChange: () => void
}

/** Input formats the resizer accepts (spec: Batch Upload — PNG/JPEG/WebP/AVIF). */
const SUPPORTED_INPUT_FORMATS: ReadonlySet<string> = new Set(['png', 'jpeg', 'webp', 'avif'])

let nextId = 0
function makeId(): string {
  nextId += 1
  return `file-${nextId}`
}

function toState(file: File): ResizeFileState {
  return {
    id: makeId(),
    file,
    preview: typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '',
    status: 'pending',
  }
}

/**
 * Batch state machine for the resizer: add → process sequentially → done.
 * Shared config applies to every file; abort keeps completed files;
 * resetForConfigChange clears results but keeps files (design AD6).
 */
export function useResizer({ adapter }: UseResizerOptions): UseResizerReturn {
  const [files, setFiles] = useState<ResizeFileState[]>([])
  const [config, setConfig] = useState<ResizeConfig>(DEFAULT_CONFIG)
  const [phase, setPhase] = useState<ResizePhase>('idle')
  const [error, setError] = useState<string | null>(null)

  const filesRef = useRef(files)
  const phaseRef = useRef(phase)
  const configRef = useRef(config)
  const controllerRef = useRef<AbortController | null>(null)
  const runningRef = useRef(false)

  useEffect(() => {
    filesRef.current = files
  }, [files])

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    return () => {
      controllerRef.current?.abort()
      for (const file of filesRef.current) {
        if (file.preview) URL.revokeObjectURL?.(file.preview)
      }
    }
  }, [])

  const progress = useMemo(() => {
    const current = files.filter((file) => file.status === 'done' || file.status === 'error').length
    return { current, total: files.length }
  }, [files])

  const setMode = useCallback((mode: ResizeMode) => {
    configRef.current = { ...configRef.current, mode }
    setConfig(configRef.current)
  }, [])

  const setDimensions = useCallback((width: number, height: number) => {
    configRef.current = { ...configRef.current, width, height }
    setConfig(configRef.current)
  }, [])

  const setFormat = useCallback((format: OutputFormat) => {
    configRef.current = { ...configRef.current, format }
    setConfig(configRef.current)
  }, [])

  const setQuality = useCallback((quality: number) => {
    configRef.current = { ...configRef.current, quality }
    setConfig(configRef.current)
  }, [])

  /**
   * Per-file resize pipeline (PR2a brief): limits → input format (HEIC
   * rejected) → decode → dimension check → geometry → encode → filename.
   */
  const processFile = useCallback(
    async (file: File): Promise<ResizeResult> => {
      assertLimits(file)
      if (detectFormat(file) === 'heic') {
        throw new Error(HEIC_REJECT_MESSAGE)
      }
      const source = await adapter.decode(file)
      const dims = checkDimensions(source.width, source.height)
      if (!dims.ok) throw new Error(dims.error)
      const geometry = computeResize({
        srcW: source.width,
        srcH: source.height,
        targetW: configRef.current.width,
        targetH: configRef.current.height,
        mode: configRef.current.mode,
      })
      const blob = await adapter.resize(
        source,
        geometry,
        configRef.current.format,
        configRef.current.quality,
      )
      const filename = generateResizedFilename(file.name, geometry.canvasW, geometry.canvasH)
      return {
        blob,
        filename,
        width: geometry.canvasW,
        height: geometry.canvasH,
        upscaled: geometry.upscaled,
      }
    },
    [adapter],
  )

  /** Sequential for-await queue over the ids captured when process() started. */
  const runQueue = useCallback(
    async (ids: string[]) => {
      const controller = controllerRef.current
      for (const id of ids) {
        if (controller?.signal.aborted) break
        const entry = filesRef.current.find((file) => file.id === id)
        if (!entry) continue
        setFiles((prev) =>
          prev.map((file) => (file.id === id ? { ...file, status: 'processing', error: undefined } : file)),
        )
        try {
          const result = await processFile(entry.file)
          setFiles((prev) =>
            prev.map((file) =>
              file.id === id ? { ...file, status: 'done', result, error: undefined } : file,
            ),
          )
        } catch (cause) {
          const message = cause instanceof Error ? cause.message : 'resize failed'
          setFiles((prev) =>
            prev.map((file) =>
              file.id === id ? { ...file, status: 'error', result: undefined, error: message } : file,
            ),
          )
        }
      }
      runningRef.current = false
      const aborted = controller?.signal.aborted ?? false
      controllerRef.current = null
      setPhase((current) => (current === 'processing' ? (aborted ? 'ready' : 'done') : current))
    },
    [processFile],
  )

  const process = useCallback(async () => {
    if (runningRef.current) return
    const current = filesRef.current
    if (current.length === 0) return
    setError(null)
    setFiles((prev) =>
      prev.map((file) =>
        file.status === 'done' || file.status === 'error'
          ? { ...file, status: 'pending', result: undefined, error: undefined }
          : file,
      ),
    )
    runningRef.current = true
    controllerRef.current = new AbortController()
    setPhase('processing')
    await runQueue(current.map((file) => file.id))
  }, [runQueue])

  const abort = useCallback(() => {
    controllerRef.current?.abort()
  }, [])

  const addFiles = useCallback((incoming: File[]) => {
    const existing = filesRef.current
    const capacity = MAX_BATCH_FILES - existing.length
    const accepted: File[] = []
    let heicSkipped = 0
    let unsupportedSkipped = 0
    let oversizeSkipped = 0
    let overCapacity = 0

    for (const file of incoming) {
      try {
        assertLimits(file)
      } catch (cause) {
        if (cause instanceof LimitError) {
          oversizeSkipped += 1
          continue
        }
        throw cause
      }
      const format = detectFormat(file)
      if (format === 'heic') {
        heicSkipped += 1
        continue
      }
      if (!SUPPORTED_INPUT_FORMATS.has(format)) {
        unsupportedSkipped += 1
        continue
      }
      if (accepted.length >= capacity) {
        overCapacity += 1
        continue
      }
      accepted.push(file)
    }

    let batchError: string | null = null
    if (accepted.length > 0) {
      try {
        assertBatchLimits([...existing.map((entry) => entry.file), ...accepted])
      } catch (cause) {
        if (cause instanceof LimitError) {
          batchError = cause.message
        } else {
          throw cause
        }
      }
    }

    // Single message slot: most actionable message wins (HEIC directs to Image
    // Converter; limits outrank the generic skipped-count notice).
    let message: string | null = null
    if (heicSkipped > 0) message = HEIC_REJECT_MESSAGE
    else if (batchError !== null) message = batchError
    else if (oversizeSkipped > 0) message = 'file exceeds 50 MB limit'
    else if (overCapacity > 0) message = BATCH_LIMIT_MESSAGE
    else if (unsupportedSkipped > 0) message = `${unsupportedSkipped} files skipped (unsupported)`

    if (batchError === null && accepted.length > 0) {
      setFiles((prev) => [...prev, ...accepted.map(toState)])
      setError(message)
      setPhase((current) => (current === 'processing' ? current : 'ready'))
    } else {
      setError(message)
    }
  }, [])

  const removeFile = useCallback((index: number) => {
    const target = filesRef.current[index]
    if (target?.preview) URL.revokeObjectURL?.(target.preview)
    setFiles((prev) => prev.filter((_, i) => i !== index))
    if (filesRef.current.length === 1) setPhase('idle')
  }, [])

  const clearAll = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    runningRef.current = false
    for (const file of filesRef.current) {
      if (file.preview) URL.revokeObjectURL?.(file.preview)
    }
    setFiles([])
    setPhase('idle')
    setError(null)
  }, [])

  const resetForConfigChange = useCallback(() => {
    if (phaseRef.current === 'processing') return
    setFiles((prev) =>
      prev.map((file) =>
        file.status === 'done' || file.status === 'error'
          ? { ...file, status: 'pending', result: undefined, error: undefined }
          : file,
      ),
    )
    setPhase((current) => (current === 'done' ? 'ready' : current))
  }, [])

  return {
    files,
    config,
    phase,
    progress,
    error,
    setMode,
    setDimensions,
    setFormat,
    setQuality,
    addFiles,
    removeFile,
    clearAll,
    process,
    abort,
    resetForConfigChange,
  }
}
