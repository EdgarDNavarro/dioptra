import { useCallback, useRef } from 'react'
import { Download, Upload, RotateCcw } from 'lucide-react'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import TargetCursor from '../../components/target-cursor/TargetCursor'
import { MetadataWarning } from '../image-converter/components/MetadataWarning'
import { createZip } from '../image-converter/core/zip'
import { SizeGrid } from './components/SizeGrid'
import { BrowserIconCanvasAdapter } from './core/canvas'
import type { IconCanvasAdapter } from './core/canvas'
import { FAVICON_FILENAME, ZIP_FILENAME, type IconSize } from './core/pure'
import { useIconGenerator } from './useIconGenerator'

const defaultAdapter = new BrowserIconCanvasAdapter()

interface IconGeneratorPageProps {
  adapter?: IconCanvasAdapter
}

export function IconGeneratorPage({ adapter = defaultAdapter }: IconGeneratorPageProps) {
  const { state, process, reset } = useIconGenerator(adapter)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (file) process(file)
    },
    [process],
  )

  const handleDownloadZip = useCallback(async () => {
    if (!state.result) return
    const files = [
      ...state.result.pngs.map((r) => ({ name: r.filename, blob: r.blob })),
      { name: FAVICON_FILENAME, blob: state.result.favicon.blob },
    ]
    const zip = await createZip(files)
    const url = URL.createObjectURL(zip)
    const a = document.createElement('a')
    a.href = url
    a.download = ZIP_FILENAME
    a.click()
    URL.revokeObjectURL(url)
  }, [state.result])

  const handleDownloadFavicon = useCallback(() => {
    if (!state.result) return
    const url = URL.createObjectURL(state.result.favicon.blob)
    const a = document.createElement('a')
    a.href = url
    a.download = FAVICON_FILENAME
    a.click()
    URL.revokeObjectURL(url)
  }, [state.result])

  const handleDownloadSingle = useCallback(
    (size: IconSize) => {
      const png = state.result?.pngs.find((r) => r.size === size)
      if (!png) return
      const url = URL.createObjectURL(png.blob)
      const a = document.createElement('a')
      a.href = url
      a.download = png.filename
      a.click()
      URL.revokeObjectURL(url)
    },
    [state.result],
  )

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
          gap: 'var(--sp-6, 1.5rem)',
        }}
      >
        {/* Metadata warning */}
        {state.phase !== 'idle' && <MetadataWarning />}

        {/* Idle state: upload */}
        {state.phase === 'idle' && (
          <div
            style={{
              border: '2px dashed var(--border-primary, #2f293a)',
              borderRadius: 'var(--radius-lg, 0.75rem)',
              padding: 'var(--sp-12, 3rem) var(--sp-6, 1.5rem)',
              textAlign: 'center',
              transition: 'border-color 0.2s',
              background: 'var(--bg-card, #1b1722)',
            }}
            onClick={() => fileInputRef.current?.click()}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-primary, #a855f7)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-primary, #2f293a)'
            }}
            className='cursor-target'
          >
            <Upload
              size={40}
              style={{ color: 'var(--text-dimmed, #a1a1aa)', marginBottom: 'var(--sp-3, 0.75rem)' }}
            />
            <p
              style={{
                fontSize: 'var(--fs-lg, 1.125rem)',
                color: 'var(--text-primary, #fff)',
                margin: 0,
                marginBottom: 'var(--sp-2, 0.5rem)',
              }}
            >
              Drop an image or click to browse
            </p>
            <p
              style={{
                fontSize: 'var(--fs-sm, 0.875rem)',
                color: 'var(--text-dimmed, #a1a1aa)',
                margin: 0,
              }}
            >
              PNG, JPEG, WebP, AVIF, HEIC — up to 50 MB
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif,image/heic,image/heif"
              style={{ display: 'none' }}
              onChange={handleFile}
            />
          </div>
        )}

        {/* Processing */}
        {state.phase === 'processing' && (
          <div style={{ textAlign: 'center', padding: 'var(--sp-8, 2rem)' }}>
            <Spinner />
            <p
              style={{
                color: 'var(--text-dimmed, #a1a1aa)',
                marginTop: 'var(--sp-3, 0.75rem)',
              }}
            >
              Generating icons from {state.file?.name ?? 'image'}...
            </p>
          </div>
        )}

        {/* Done */}
        {state.phase === 'done' && state.result && (
          <>
            {/* Crop / upscale warnings */}
            {state.result.cropped && (
              <div
                style={{
                  background: 'var(--bg-card, #1b1722)',
                  border: '1px solid var(--border-primary, #2f293a)',
                  borderRadius: 'var(--radius-md, 0.5rem)',
                  padding: 'var(--sp-3, 0.75rem) var(--sp-4, 1rem)',
                  color: 'var(--color-accent, #b497cf)',
                  fontSize: 'var(--fs-sm, 0.875rem)',
                }}
              >
                Non-square image center-cropped to {state.result.originalWidth}×
                {state.result.originalHeight}.
              </div>
            )}
            {state.result.upscaled && (
              <div
                style={{
                  background: 'var(--bg-card, #1b1722)',
                  border: '1px solid var(--border-primary, #2f293a)',
                  borderRadius: 'var(--radius-md, 0.5rem)',
                  padding: 'var(--sp-3, 0.75rem) var(--sp-4, 1rem)',
                  color: 'var(--color-accent, #b497cf)',
                  fontSize: 'var(--fs-sm, 0.875rem)',
                }}
              >
                Source smaller than 1024px — larger icons were upscaled.
              </div>
            )}

            {/* Download buttons */}
            <div
              style={{
                display: 'flex',
                gap: 'var(--sp-3, 0.75rem)',
                flexWrap: 'wrap',
                alignItems: 'center',
              }}
            >
              <Button className='cursor-target' onClick={handleDownloadZip}>
                <Download size={16} style={{ marginRight: 'var(--sp-2, 0.5rem)' }} />
                Download All (ZIP)
              </Button>
              <button
                className='cursor-target'
                type="button"
                onClick={handleDownloadFavicon}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--color-primary, #a855f7)',
                  borderRadius: 'var(--radius-md, 0.5rem)',
                  color: 'var(--color-primary, #a855f7)',
                  padding: 'var(--sp-2, 0.5rem) var(--sp-4, 1rem)',
                  fontSize: 'var(--fs-sm, 0.875rem)',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--color-primary)'
                  e.currentTarget.style.color = '#fff'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent'
                  e.currentTarget.style.color = 'var(--color-primary)'
                }}
              >
                Download favicon.ico
              </button>
              <button
                type="button"
                onClick={reset}
                className='cursor-target'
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

            {/* Preview grid */}
            <SizeGrid results={state.result.pngs} onDownloadSingle={handleDownloadSingle} />
          </>
        )}

        {/* Error */}
        {state.phase === 'error' && (
          <div style={{ textAlign: 'center', padding: 'var(--sp-8, 2rem)' }}>
            <p
              style={{
                color: '#f87171',
                fontSize: 'var(--fs-lg, 1.125rem)',
                marginBottom: 'var(--sp-4, 1rem)',
              }}
            >
              {state.error}
            </p>
            <Button onClick={reset}>
              <RotateCcw size={14} style={{ marginRight: 'var(--sp-2, 0.5rem)' }} />
              Try Again
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default IconGeneratorPage
