import type { OutputFormat } from '../core/pure'

interface FormatSelectorProps {
  format: OutputFormat
  quality: number
  onFormatChange: (format: OutputFormat) => void
  onQualityChange: (quality: number) => void
  showJpegNote?: boolean
}

const FORMATS: { value: OutputFormat; label: string }[] = [
  { value: 'png', label: 'PNG' },
  { value: 'jpeg', label: 'JPEG' },
]

export function FormatSelector({
  format,
  quality,
  onFormatChange,
  onQualityChange,
  showJpegNote,
}: FormatSelectorProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2, 0.5rem)' }}>
      <span
        style={{
          fontSize: 'var(--fs-sm, 0.875rem)',
          color: 'var(--text-dimmed, #a1a1aa)',
          fontWeight: 500,
        }}
      >
        Format
      </span>

      <div style={{ display: 'flex', gap: 'var(--sp-1, 0.25rem)' }}>
        {FORMATS.map((f) => {
          const active = format === f.value
          return (
            <button
              key={f.value}
              type="button"
              onClick={() => onFormatChange(f.value)}
              className="cursor-target"
              style={{
                padding: 'var(--sp-1, 0.25rem) var(--sp-3, 0.75rem)',
                borderRadius: 'var(--radius-full, 9999px)',
                border: active
                  ? '1px solid var(--color-primary, #a855f7)'
                  : '1px solid var(--border-primary, #2f293a)',
                background: active ? 'var(--color-primary, #a855f7)' : 'transparent',
                color: active ? '#fff' : 'var(--text-dimmed, #a1a1aa)',
                fontSize: 'var(--fs-xs, 0.75rem)',
                fontWeight: active ? 600 : 400,
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  e.currentTarget.style.borderColor = 'var(--color-primary, #a855f7)'
                  e.currentTarget.style.color = 'var(--color-primary, #a855f7)'
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  e.currentTarget.style.borderColor = 'var(--border-primary, #2f293a)'
                  e.currentTarget.style.color = 'var(--text-dimmed, #a1a1aa)'
                }
              }}
            >
              {f.label}
            </button>
          )
        })}
      </div>

      {format === 'jpeg' && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--sp-1, 0.25rem)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2, 0.5rem)' }}>
            <span
              style={{
                fontSize: 'var(--fs-xs, 0.75rem)',
                color: 'var(--text-dimmed, #a1a1aa)',
              }}
            >
              Quality
            </span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.01}
              value={quality}
              onChange={(e) => onQualityChange(Number(e.target.value))}
              style={{
                flex: 1,
                accentColor: 'var(--color-primary, #a855f7)',
              }}
            />
            <span
              style={{
                fontSize: 'var(--fs-xs, 0.75rem)',
                color: 'var(--text-dimmed, #a1a1aa)',
                fontFamily: 'var(--font-mono)',
                minWidth: '2.5rem',
              }}
            >
              {Math.round(quality * 100)}%
            </span>
          </div>
          {showJpegNote && (
            <span
              style={{
                fontSize: 'var(--fs-xs, 0.75rem)',
                color: 'var(--color-accent, #b497cf)',
              }}
            >
              White background added for JPEG output in Fit mode.
            </span>
          )}
        </div>
      )}
    </div>
  )
}
