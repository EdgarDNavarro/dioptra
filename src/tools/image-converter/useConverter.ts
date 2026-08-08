import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CanvasAdapter } from './core/canvas'
import { LimitError, assertBatchLimits, assertLimits } from './core/limits'
import { createPipeline } from './core/pipeline'
import type { ConversionResult } from './core/pipeline'
import { detectFormat, isSupportedInput } from './core/pure'
import type { OutputFormat } from './core/pure'

export type FileStatus = 'pending' | 'decoding' | 'encoding' | 'needs-background' | 'done' | 'error'
/** 'loading' is reserved for future async add/preview work and is not emitted in v1. */
export type BatchStatus = 'idle' | 'loading' | 'ready' | 'converting' | 'done' | 'error'

export interface FileState {
  id: string
  file: File
  preview: string
  status: FileStatus
  output?: Blob
  filename?: string
  error?: string
  metadataLost?: boolean
  width?: number
  height?: number
  hasAlpha?: boolean
}

export interface UseConverterOptions {
  adapter: CanvasAdapter
  initialTargetFormat?: OutputFormat
  initialQuality?: number
}

export interface UseConverterResult {
  batchStatus: BatchStatus
  files: FileState[]
  targetFormat: OutputFormat
  quality: number
  batchError?: string
  pendingBackground: FileState | null
  setTargetFormat: (format: OutputFormat) => void
  setQuality: (quality: number) => void
  addFiles: (files: readonly File[]) => void
  removeFile: (id: string) => void
  clearAll: () => void
  convert: () => void
  abort: () => void
  resolveBackground: (color: string) => void
}

let nextId = 0
function makeId(): string {
  nextId += 1
  return `file-${nextId}`
}

function toState(file: File): FileState {
  return {
    id: makeId(),
    file,
    preview: typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '',
    status: 'pending',
  }
}

/** Map a pipeline result onto a file's next state (pure; unit-tested via the hook). */
function nextState(entry: FileState, result: ConversionResult): FileState {
  switch (result.status) {
    case 'done':
      return {
        ...entry,
        status: 'done',
        output: result.blob,
        filename: result.filename,
        metadataLost: result.metadataLost,
        width: result.width,
        height: result.height,
        hasAlpha: result.hasAlpha,
      }
    case 'error':
      return { ...entry, status: 'error', error: result.error, metadataLost: result.metadataLost }
    default:
      return {
        ...entry,
        status: 'needs-background',
        metadataLost: result.metadataLost,
        width: result.width,
        height: result.height,
        hasAlpha: result.hasAlpha,
      }
  }
}

/**
 * Batch state machine for the converter: add → convert sequentially → done.
 * Design decision 4: sequential for-await queue with per-file status and
 * abort that keeps completed files. Alpha→opaque pauses the queue on a
 * background prompt; resolveBackground resumes with the chosen color.
 */
export function useConverter({
  adapter,
  initialTargetFormat = 'png',
  initialQuality = 0.92,
}: UseConverterOptions): UseConverterResult {
  const [files, setFiles] = useState<FileState[]>([])
  const [batchStatus, setBatchStatus] = useState<BatchStatus>('idle')
  const [batchError, setBatchError] = useState<string>()
  const [targetFormat, setTargetFormatState] = useState<OutputFormat>(initialTargetFormat)
  const [quality, setQualityState] = useState(initialQuality)
  const [pendingBackground, setPendingBackground] = useState<FileState | null>(null)

  const filesRef = useRef(files)
  const batchStatusRef = useRef(batchStatus)
  const formatRef = useRef(targetFormat)
  const qualityRef = useRef(quality)
  const convertRef = useMemo(() => createPipeline(adapter), [adapter])
  const abortRef = useRef(false)
  const runningRef = useRef(false)
  const backgroundIdRef = useRef<string | null>(null)
  const bgColorRef = useRef<string | undefined>(undefined)
  const queueRef = useRef<{ ids: string[]; index: number }>({ ids: [], index: 0 })

  useEffect(() => {
    filesRef.current = files
  }, [files])

  useEffect(() => {
    batchStatusRef.current = batchStatus
  }, [batchStatus])

  useEffect(() => {
    return () => {
      abortRef.current = true
      for (const file of filesRef.current) {
        if (file.preview) URL.revokeObjectURL?.(file.preview)
      }
    }
  }, [])

  const applyResult = useCallback((id: string, result: ConversionResult) => {
    setFiles((prev) => prev.map((file) => (file.id === id ? nextState(file, result) : file)))
  }, [])

  const convertOne = useCallback(
    async (entry: FileState, backgroundColor?: string): Promise<ConversionResult> => {
      setFiles((prev) =>
        prev.map((file) => (file.id === entry.id ? { ...file, status: 'decoding', error: undefined } : file)),
      )
      return convertRef({
        file: entry.file,
        targetFormat: formatRef.current,
        quality: qualityRef.current,
        backgroundColor,
        onStage: (stage) => {
          if (stage === 'encoding') {
            setFiles((prev) =>
              prev.map((file) => (file.id === entry.id ? { ...file, status: 'encoding' } : file)),
            )
          }
        },
      })
    },
    [convertRef],
  )

  const runQueue = useCallback(async () => {
    while (queueRef.current.index < queueRef.current.ids.length) {
      if (abortRef.current) break
      const id = queueRef.current.ids[queueRef.current.index]
      const entry = filesRef.current.find((file) => file.id === id)
      if (!entry) {
        queueRef.current.index += 1
        continue
      }
      const color = bgColorRef.current
      bgColorRef.current = undefined
      const result = await convertOne(entry, color)
      if (result.status === 'needs-background') {
        backgroundIdRef.current = id
        const updated = nextState(entry, result)
        setFiles((prev) => prev.map((file) => (file.id === id ? updated : file)))
        setPendingBackground(updated)
        return
      }
      applyResult(id, result)
      queueRef.current.index += 1
    }
    runningRef.current = false
    setBatchStatus((current) => (current === 'converting' ? (abortRef.current ? 'ready' : 'done') : current))
  }, [applyResult, convertOne])

  const convert = useCallback(() => {
    if (runningRef.current || backgroundIdRef.current !== null) return
    const current = filesRef.current
    if (current.length === 0) return
    abortRef.current = false
    setBatchError(undefined)
    setFiles((prev) =>
      prev.map((file) =>
        file.status === 'done' || file.status === 'error'
          ? { ...file, status: 'pending', output: undefined, error: undefined }
          : file,
      ),
    )
    queueRef.current = { ids: current.map((file) => file.id), index: 0 }
    runningRef.current = true
    setBatchStatus('converting')
    void runQueue()
  }, [runQueue])

  const abort = useCallback(() => {
    abortRef.current = true
    const backgroundId = backgroundIdRef.current
    if (backgroundId !== null) {
      backgroundIdRef.current = null
      runningRef.current = false
      setPendingBackground(null)
      setFiles((prev) =>
        prev.map((file) => (file.id === backgroundId ? { ...file, status: 'pending' } : file)),
      )
      setBatchStatus('ready')
    }
  }, [])

  const resolveBackground = useCallback(
    (color: string) => {
      if (backgroundIdRef.current === null) return
      bgColorRef.current = color
      backgroundIdRef.current = null
      setPendingBackground(null)
      void runQueue()
    },
    [runQueue],
  )

  const addFiles = useCallback((incoming: readonly File[]) => {
    const supported = incoming.filter((file) => isSupportedInput(detectFormat(file)))
    if (supported.length === 0) {
      setBatchError('no supported image files in selection')
      setBatchStatus('error')
      return
    }
    try {
      // Reject oversized files immediately, before any queue work (task 5.3).
      for (const file of supported) assertLimits(file)
      assertBatchLimits([...filesRef.current.map((file) => file.file), ...supported])
    } catch (error) {
      if (error instanceof LimitError) {
        setBatchError(error.message)
        setBatchStatus('error')
        return
      }
      throw error
    }
    const additions = supported.map(toState)
    setFiles((prev) => [...prev, ...additions])
    setBatchStatus('ready')
    setBatchError(undefined)
  }, [])

  const removeFile = useCallback((id: string) => {
    const target = filesRef.current.find((file) => file.id === id)
    if (target?.preview) URL.revokeObjectURL?.(target.preview)
    setFiles((prev) => prev.filter((file) => file.id !== id))
    if (backgroundIdRef.current === id) {
      backgroundIdRef.current = null
      setPendingBackground(null)
    }
    if (filesRef.current.length === 1) setBatchStatus('idle')
  }, [])

  const clearAll = useCallback(() => {
    abortRef.current = true
    runningRef.current = false
    backgroundIdRef.current = null
    for (const file of filesRef.current) {
      if (file.preview) URL.revokeObjectURL?.(file.preview)
    }
    setFiles([])
    setPendingBackground(null)
    setBatchError(undefined)
    setBatchStatus('idle')
  }, [])

  const resetForChange = useCallback(() => {
    if (batchStatusRef.current === 'converting') return
    setPendingBackground(null)
    backgroundIdRef.current = null
    setFiles((prev) =>
      prev.map((file) =>
        file.status === 'done' || file.status === 'error' || file.status === 'needs-background'
          ? { ...file, status: 'pending', output: undefined, error: undefined }
          : file,
      ),
    )
    setBatchStatus((current) => (current === 'done' ? 'ready' : current))
  }, [])

  const setTargetFormat = useCallback(
    (format: OutputFormat) => {
      formatRef.current = format
      setTargetFormatState(format)
      resetForChange()
    },
    [resetForChange],
  )

  const setQuality = useCallback(
    (newQuality: number) => {
      qualityRef.current = newQuality
      setQualityState(newQuality)
      resetForChange()
    },
    [resetForChange],
  )

  return {
    batchStatus,
    files,
    targetFormat,
    quality,
    batchError,
    pendingBackground,
    setTargetFormat,
    setQuality,
    addFiles,
    removeFile,
    clearAll,
    convert,
    abort,
    resolveBackground,
  }
}
