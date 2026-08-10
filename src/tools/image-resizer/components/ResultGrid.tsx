import { Download } from 'lucide-react'
import type { ResizeFileState } from '../useResizer'

interface ResultGridProps {
  files: ResizeFileState[]
  onDownloadSingle: (index: number) => void
}

export function ResultGrid({ files, onDownloadSingle }: ResultGridProps) {
  const done = files.filter((f) => f.status === 'done' && f.result)

  if (done.length === 0) return null

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
        gap: 'var(--sp-4, 1rem)',
        width: '100%',
      }}
    >
      {done.map((f) => {
        const r = f.result!
        const objectUrl = URL.createObjectURL(r.blob)

        return (
          <div
            key={f.id}
            style={{
              background: 'var(--bg-card, #1b1722)',
              border: '1px solid var(--border-primary, #2f293a)',
              borderRadius: 'var(--radius-md, 0.5rem)',
              padding: 'var(--sp-3, 0.75rem)',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--sp-2, 0.5rem)',
            }}
          >
            <span
              style={{
                fontSize: 'var(--fs-xs, 0.75rem)',
                color: 'var(--text-dimmed, #a1a1aa)',
                fontFamily: 'var(--font-mono)',
                wordBreak: 'break-all',
              }}
              title={f.file.name}
            >
              {f.file.name.length > 20 ? `${f.file.name.slice(0, 18)}…` : f.file.name}
            </span>

            <img
              src={objectUrl}
              alt={r.filename}
              style={{
                width: '100%',
                height: 'auto',
                imageRendering: r.width <= 64 ? 'pixelated' : 'auto',
                objectFit: 'contain',
                borderRadius: 'var(--radius-sm, 0.25rem)',
              }}
              onLoad={() => URL.revokeObjectURL(objectUrl)}
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: 'var(--fs-xs, 0.75rem)',
              }}
            >
              <span style={{ color: 'var(--text-dimmed, #a1a1aa)', fontFamily: 'var(--font-mono)' }}>
                {r.width}×{r.height}
              </span>

              {r.upscaled && (
                <span
                  style={{
                    color: 'var(--color-accent, #b497cf)',
                    fontSize: 'var(--fs-xs, 0.75rem)',
                  }}
                >
                  ↑
                </span>
              )}

              <button
                type="button"
                onClick={() => onDownloadSingle(files.indexOf(f))}
                className="cursor-target"
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-primary, #2f293a)',
                  borderRadius: 'var(--radius-sm, 0.25rem)',
                  color: 'var(--text-dimmed, #a1a1aa)',
                  padding: 'var(--sp-1, 0.25rem) var(--sp-2, 0.5rem)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--sp-1, 0.25rem)',
                  transition: 'color 0.15s, border-color 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--color-primary, #a855f7)'
                  e.currentTarget.style.borderColor = 'var(--color-primary, #a855f7)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-dimmed, #a1a1aa)'
                  e.currentTarget.style.borderColor = 'var(--border-primary, #2f293a)'
                }}
              >
                <Download size={12} />
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
