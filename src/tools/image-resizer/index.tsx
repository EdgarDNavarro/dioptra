import { useCallback, useRef, useState } from 'react'
import { Download, RotateCcw, Upload, X } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import TargetCursor from '../../components/target-cursor/TargetCursor'
import { MetadataWarning } from '../image-converter/components/MetadataWarning'
import { createZip } from '../image-converter/core/zip'
import { ModeSelector } from './components/ModeSelector'
import { DimensionInputs } from './components/DimensionInputs'
import { FormatSelector } from './components/FormatSelector'
import { ResultGrid } from './components/ResultGrid'
import { BrowserCanvasAdapter } from './core/canvas'
import type { ResizeCanvasAdapter } from './core/canvas'
import { validateDimensions } from './core/pure'
import { useResizer } from './useResizer'

const defaultAdapter = new BrowserCanvasAdapter()

interface ResizerPageProps {
  adapter?: ResizeCanvasAdapter
}

export function ResizerPage({ adapter = defaultAdapter }: ResizerPageProps) {
  const {
    files,
    config,
    phase,
    progress,
    error: batchError,
    setMode,
    setDimensions,
    setFormat,
    setQuality,
    addFiles,
    removeFile,
    clearAll,
    process,
    abort,
    resetForConfigChange: _resetForConfigChange,
  } = useResizer({ adapter })

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)
  const [dimError, setDimError] = useState<string | null>(null)

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        addFiles(Array.from(e.target.files))
        e.target.value = ''
      }
    },
    [addFiles],
  )

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      if (e.dataTransfer.files.length > 0) {
        addFiles(Array.from(e.dataTransfer.files))
      }
    },
    [addFiles],
  )

  const handleResize = useCallback(async () => {
    setDimError(null)
    if (!validateDimensions(config.width, config.height)) {
      setDimError('Dimensions must be between 1 and 16384')
      return
    }
    await process()
  }, [config.width, config.height, process])

  const handleDimensionsChange = useCallback(
    (w: number, h: number) => {
      setDimError(null)
      setDimensions(w, h)
    },
    [setDimensions],
  )

  const handleDownloadZip = useCallback(async () => {
    const done = files.filter((f) => f.status === 'done' && f.result)
    if (done.length === 0) return
    const zipFiles = done.map((f) => ({
      name: f.result!.filename,
      blob: f.result!.blob,
    }))
    const zip = await createZip(zipFiles)
    const url = URL.createObjectURL(zip)
    const a = document.createElement('a')
    a.href = url
    a.download = 'resized-images.zip'
    a.click()
    URL.revokeObjectURL(url)
  }, [files])

  const handleDownloadSingle = useCallback(
    (index: number) => {
      const f = files[index]
      if (!f?.result) return
      const url = URL.createObjectURL(f.result.blob)
      const a = document.createElement('a')
      a.href = url
      a.download = f.result.filename
      a.click()
      URL.revokeObjectURL(url)
    },
    [files],
  )

  const pending = files.filter((f) => f.status === 'pending').length
  const done = files.filter((f) => f.status === 'done').length
  const hasFiles = files.length > 0
  const isProcessing = phase === 'processing'
  const isDone = phase === 'done'

  return (
    <div style={{ position: 'relative' }}>
      <TargetCursor />

      <div
        style={{
          maxWidth: '960px',
          margin: '0 auto',
          padding: 'var(--sp-6, 1.5rem) var(--sp-4, 1rem)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--sp-5, 1.25rem)',
        }}
      >
        {phase !== 'idle' && <MetadataWarning />}

        {/* Config bar: Mode + Dimensions + Format */}
        {!isDone && (
          <div
            style={{
              background: 'var(--bg-card, #1b1722)',
              border: '1px solid var(--border-primary, #2f293a)',
              borderRadius: 'var(--radius-lg, 0.75rem)',
              padding: 'var(--sp-4, 1rem) var(--sp-5, 1.25rem)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--sp-4, 1rem)',
              alignItems: 'flex-start',
            }}
          >
            <ModeSelector mode={config.mode} onChange={setMode} />
            <DimensionInputs
              width={config.width}
              height={config.height}
              onChange={handleDimensionsChange}
              error={dimError}
            />
            <FormatSelector
              format={config.format}
              quality={config.quality}
              onFormatChange={setFormat}
              onQualityChange={setQuality}
              showJpegNote={config.mode === 'fit' && config.format === 'jpeg'}
            />
          </div>
        )}

        {/* Drop zone / file list */}
        {!isDone && (
          <>
            {/* Upload area when no files */}
            {!hasFiles && (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDragOver(true)
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                className="cursor-target"
                style={{
                  border: `2px dashed ${dragOver ? 'var(--color-primary, #a855f7)' : 'var(--border-primary, #2f293a)'}`,
                  borderRadius: 'var(--radius-lg, 0.75rem)',
                  padding: 'var(--sp-12, 3rem) var(--sp-6, 1.5rem)',
                  textAlign: 'center',
                  background: dragOver ? 'var(--bg-hover, #373044)' : 'var(--bg-card, #1b1722)',
                  transition: 'all 0.2s',
                }}
              >
                <Upload
                  size={40}
                  style={{ color: 'var(--text-dimmed, #a1a1aa)', marginBottom: 'var(--sp-3, 0.75rem)' }}
                />
                <p
                  style={{
                    fontSize: 'var(--fs-lg, 1.125rem)',
                    color: 'var(--text-primary, #fff)',
                    margin: '0 0 var(--sp-2, 0.5rem)',
                  }}
                >
                  Drop images here or click to browse
                </p>
                <p style={{ fontSize: 'var(--fs-sm, 0.875rem)', color: 'var(--text-dimmed, #a1a1aa)', margin: 0 }}>
                  PNG, JPEG, WebP, AVIF — up to 50 MB, 10 files
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handleFileInput}
                />
              </div>
            )}

            {/* File cards when files are added */}
            {hasFiles && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2, 0.5rem)' }}>
                {files.map((f, i) => {
                  const isCurrent = f.status === 'processing'
                  return (
                    <div
                      key={f.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--sp-3, 0.75rem)',
                        padding: 'var(--sp-3, 0.75rem)',
                        background: isCurrent ? 'var(--bg-hover, #373044)' : 'var(--bg-card, #1b1722)',
                        border: '1px solid var(--border-primary, #2f293a)',
                        borderRadius: 'var(--radius-md, 0.5rem)',
                      }}
                    >
                      <span
                        style={{
                          flex: 1,
                          fontSize: 'var(--fs-sm, 0.875rem)',
                          color: f.status === 'error' ? '#f87171' : 'var(--text-primary, #fff)',
                          wordBreak: 'break-all',
                        }}
                      >
                        {f.file.name}
                      </span>

                      <span
                        style={{
                          fontSize: 'var(--fs-xs, 0.75rem)',
                          color: f.status === 'done'
                            ? '#4ade80'
                            : f.status === 'error'
                              ? '#f87171'
                              : f.status === 'processing'
                                ? 'var(--color-primary, #a855f7)'
                                : 'var(--text-dimmed, #a1a1aa)',
                        }}
                      >
                        {f.status === 'done'
                          ? '✓'
                          : f.status === 'error'
                            ? '✗'
                            : f.status === 'processing'
                              ? '…'
                              : 'pending'}
                      </span>

                      {f.status !== 'processing' && (
                        <button
                          type="button"
                          onClick={() => removeFile(i)}
                          className="cursor-target"
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--text-dimmed, #a1a1aa)',
                            padding: 2,
                          }}
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  )
                })}

                {/* Batch actions */}
                <div style={{ display: 'flex', gap: 'var(--sp-3, 0.75rem)', alignItems: 'center', marginTop: 'var(--sp-2, 0.5rem)' }}>
                  {!isProcessing && pending > 0 && (
                    <Button className="cursor-target" onClick={handleResize}>
                      Resize {pending} file{pending !== 1 ? 's' : ''}
                    </Button>
                  )}
                  {isProcessing && (
                    <>
                      <Button className="cursor-target" onClick={abort} style={{ background: '#f87171' }}>
                        Abort
                      </Button>
                      <span style={{ fontSize: 'var(--fs-sm, 0.875rem)', color: 'var(--text-dimmed, #a1a1aa)' }}>
                        {progress.current} of {progress.total}
                      </span>
                      <Spinner />
                    </>
                  )}
                  {!isProcessing && hasFiles && (
                    <button
                      type="button"
                      onClick={clearAll}
                      className="cursor-target"
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--border-primary, #2f293a)',
                        borderRadius: 'var(--radius-md, 0.5rem)',
                        color: 'var(--text-dimmed, #a1a1aa)',
                        padding: 'var(--sp-2, 0.5rem) var(--sp-4, 1rem)',
                        fontSize: 'var(--fs-sm, 0.875rem)',
                      }}
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Done state: Results + Download */}
        {isDone && (
          <>
            <div style={{ display: 'flex', gap: 'var(--sp-3, 0.75rem)', alignItems: 'center', flexWrap: 'wrap' }}>
              <Button className="cursor-target" onClick={handleDownloadZip}>
                <Download className="cursor-target" size={16} style={{ marginRight: 'var(--sp-2, 0.5rem)' }} />
                Download All (ZIP)
              </Button>
              <span style={{ fontSize: 'var(--fs-sm, 0.875rem)', color: 'var(--text-dimmed, #a1a1aa)' }}>
                {done} file{done !== 1 ? 's' : ''} resized
              </span>
              <button
                type="button"
                onClick={clearAll}
                className="cursor-target"
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-primary, #2f293a)',
                  borderRadius: 'var(--radius-md, 0.5rem)',
                  color: 'var(--text-dimmed, #a1a1aa)',
                  padding: 'var(--sp-2, 0.5rem) var(--sp-4, 1rem)',
                  fontSize: 'var(--fs-sm, 0.875rem)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--sp-2, 0.5rem)',
                  marginLeft: 'auto',
                }}
              >
                <RotateCcw size={14} />
                Start Over
              </button>
            </div>

            <ResultGrid files={files} onDownloadSingle={handleDownloadSingle} />
          </>
        )}

        {/* Error */}
        {batchError && (
          <div style={{ textAlign: 'center', padding: 'var(--sp-4, 1rem)' }}>
            <p style={{ color: '#f87171', fontSize: 'var(--fs-sm, 0.875rem)' }}>{batchError}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default ResizerPage
