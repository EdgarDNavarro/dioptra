import { Download } from 'lucide-react'
import type { IconResult, IconSize } from '../core/pure'

interface SizeGridProps {
  results: IconResult[]
  onDownloadSingle: (size: IconSize) => void
}

export function SizeGrid({ results, onDownloadSingle }: SizeGridProps) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))',
        gap: 'var(--sp-4, 1rem)',
        width: '100%',
      }}
    >
      {results.map((r) => {
        const objectUrl = URL.createObjectURL(r.blob)
        const isSmall = r.size <= 64

        return (
          <div
            key={r.size}
            style={{
              background: 'var(--bg-card, #1b1722)',
              border: '1px solid var(--border-primary, #2f293a)',
              borderRadius: 'var(--radius-md, 0.5rem)',
              padding: 'var(--sp-3, 0.75rem)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 'var(--sp-2, 0.5rem)',
            }}
          >
            <span
              style={{
                fontSize: 'var(--fs-xs, 0.75rem)',
                color: 'var(--text-dimmed, #a1a1aa)',
                fontFamily: 'var(--font-mono)',
              }}
            >
              {r.size}×{r.size}
            </span>

            <img
              src={objectUrl}
              alt={`${r.size}×${r.size} icon`}
              style={{
                width: isSmall ? r.size : Math.min(r.size, 96),
                height: isSmall ? r.size : Math.min(r.size, 96),
                imageRendering: isSmall ? 'pixelated' : 'auto',
                objectFit: 'contain',
              }}
              onLoad={() => URL.revokeObjectURL(objectUrl)}
            />

            <button
              type="button"
              onClick={() => onDownloadSingle(r.size as IconSize)}
              style={{
                background: 'transparent',
                border: '1px solid var(--border-primary, #2f293a)',
                borderRadius: 'var(--radius-sm, 0.25rem)',
                color: 'var(--text-dimmed, #a1a1aa)',
                padding: 'var(--sp-1, 0.25rem) var(--sp-2, 0.5rem)',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--sp-1, 0.25rem)',
                fontSize: 'var(--fs-xs, 0.75rem)',
                transition: 'color 0.15s, border-color 0.15s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--color-primary)'
                e.currentTarget.style.borderColor = 'var(--color-primary)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-dimmed)'
                e.currentTarget.style.borderColor = 'var(--border-primary)'
              }}
              className='cursor-target'
            >
              <Download size={12} />
              PNG
            </button>
          </div>
        )
      })}
    </div>
  )
}
