import { useEffect, useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { BackgroundColorDialog } from './components/BackgroundColorDialog'
import { ConversionOptions } from './components/ConversionOptions'
import { DownloadButton } from './components/DownloadButton'
import { DropZone } from './components/DropZone'
import { FileList } from './components/FileList'
import { OutputPreview } from './components/OutputPreview'
import { BrowserCanvasAdapter } from './core/canvas'
import type { CanvasAdapter } from './core/canvas'
import { detectAvifSupport } from './core/capabilities'
import { createZip } from './core/zip'
import { useConverter } from './useConverter'

const defaultAdapter = new BrowserCanvasAdapter()

interface ConverterPageProps {
  /** Test seam: inject a fake CanvasAdapter (design decision 1). Defaults to the browser adapter. */
  adapter?: CanvasAdapter
}

/**
 * Full converter page: DropZone top, ConversionOptions sidebar, FileList +
 * OutputPreview main area. Batch flow is sequential (hook), zip packaging is
 * prepared as soon as outputs exist, and alpha→opaque pauses on a background
 * prompt. MetadataWarning lives in the ToolShell header slot (router/registry).
 */
export function ConverterPage({ adapter = defaultAdapter }: ConverterPageProps) {
  const {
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
  } = useConverter({ adapter })

  const [avifEnabled, setAvifEnabled] = useState(false)
  const [zip, setZip] = useState<Blob>()
  const [zipping, setZipping] = useState(false)

  const converting = batchStatus === 'converting'
  const doneFiles = useMemo(() => files.filter((file) => file.status === 'done' && file.output), [files])
  const completedCount = files.filter((file) => file.status === 'done' || file.status === 'error').length

  // AVIF capability gate: enable the AVIF option only when the encoder exists.
  useEffect(() => {
    let cancelled = false
    void detectAvifSupport().then((ok) => {
      if (!cancelled) setAvifEnabled(ok)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Prepare the batch zip as soon as outputs exist (design decision 5).
  useEffect(() => {
    if (doneFiles.length === 0) return
    let cancelled = false
    setZipping(true)
    createZip(
      doneFiles.map((file) => ({ name: file.filename ?? `${file.file.name}.out`, blob: file.output! })),
    )
      .then((blob) => {
        if (!cancelled) setZip(blob)
      })
      .catch(() => {
        if (!cancelled) setZip(undefined)
      })
      .finally(() => {
        if (!cancelled) setZipping(false)
      })
    return () => {
      cancelled = true
    }
  }, [doneFiles])

  return (
    <div className="converter-page">
      <aside className="converter-page__sidebar">
        <ConversionOptions
          targetFormat={targetFormat}
          quality={quality}
          avifEnabled={avifEnabled}
          onTargetFormatChange={setTargetFormat}
          onQualityChange={setQuality}
          disabled={converting}
        />
        <div className="converter-page__actions">
          <Button disabled={files.length === 0 || converting} onClick={convert}>
            {converting ? 'Converting…' : 'Convert'}
          </Button>
          {converting && (
            <Button variant="ghost" onClick={abort}>
              Abort
            </Button>
          )}
          {!converting && files.length > 0 && (
            <Button variant="ghost" onClick={clearAll}>
              Clear all
            </Button>
          )}
          {doneFiles.length > 0 &&
            (zip ? (
              <DownloadButton
                blob={zip}
                filename="image-converter.zip"
                label="Download All (ZIP)"
                variant="ghost"
              />
            ) : (
              <Button variant="ghost" disabled>
                {zipping ? 'Packaging…' : 'Preparing…'}
              </Button>
            ))}
        </div>
      </aside>

      <div className="converter-page__main">
        <DropZone onAddFiles={addFiles} fileCount={files.length} disabled={converting} />
        {batchError && (
          <p className="converter-page__error" role="alert">
            {batchError}
          </p>
        )}
        {converting && (
          <div
            className="converter-progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={files.length}
            aria-valuenow={completedCount}
            aria-label="Conversion progress"
          >
            <div
              className="converter-progress__bar"
              style={{ width: `${(completedCount / Math.max(files.length, 1)) * 100}%` }}
            />
            <span className="converter-progress__label">
              Converting {completedCount}/{files.length}
            </span>
          </div>
        )}
        <FileList files={files} onRemove={removeFile} />
        <section className="converter-page__results" aria-label="Conversion results">
          {converting && doneFiles.length === 0 ? (
            <div className="converter-skeleton" role="status" aria-label="Converting…">
              <span className="converter-skeleton__block" />
              <span className="converter-skeleton__block" />
            </div>
          ) : (
            doneFiles.map((file) => <OutputPreview key={file.id} file={file} />)
          )}
        </section>
      </div>

      <BackgroundColorDialog
        open={pendingBackground !== null}
        fileName={pendingBackground?.file.name}
        onResolve={resolveBackground}
        onCancel={abort}
      />
    </div>
  )
}

export default function ImageConverterPage() {
  return <ConverterPage />
}
