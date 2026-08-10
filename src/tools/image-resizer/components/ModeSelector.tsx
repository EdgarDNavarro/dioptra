import { useState } from 'react'
import { Info, Maximize, Crop, StretchHorizontal, ArrowLeftRight, ArrowUpDown } from 'lucide-react'
import { Dialog } from '../../../components/ui/Dialog'
import type { ResizeMode } from '../core/pure'

interface ModeSelectorProps {
  mode: ResizeMode
  onChange: (mode: ResizeMode) => void
}

const MODES: { value: ResizeMode; icon: typeof Maximize; label: string }[] = [
  { value: 'fit', icon: Maximize, label: 'Fit' },
  { value: 'cover', icon: Crop, label: 'Cover' },
  { value: 'stretch', icon: StretchHorizontal, label: 'Stretch' },
  { value: 'width-only', icon: ArrowLeftRight, label: 'Width' },
  { value: 'height-only', icon: ArrowUpDown, label: 'Height' },
]

const MODE_DETAILS: Record<
  ResizeMode,
  { title: string; description: string; example: string }
> = {
  fit: {
    title: 'Fit',
    description:
      'Scales the image down to fit entirely within your target dimensions while keeping the original aspect ratio. Any empty space is filled with transparency (PNG) or white (JPEG).',
    example: '1920×1080 → 800×600 becomes 800×450, centered with letterboxing.',
  },
  cover: {
    title: 'Cover',
    description:
      'Scales the image to completely cover the target dimensions, then crops the excess from the center. The result is always exactly the size you specify.',
    example: '1920×1080 → 800×600 becomes 1067×600, cropped to 800×600.',
  },
  stretch: {
    title: 'Stretch',
    description:
      'Stretches the image to fit the exact target dimensions, ignoring the original aspect ratio. This may distort the image.',
    example: '1920×1080 → 800×600 becomes exactly 800×600, stretched.',
  },
  'width-only': {
    title: 'Width Only',
    description:
      'Sets the output width to your target. The height is calculated automatically to preserve the original aspect ratio.',
    example: '1920×1080 → 800 wide becomes 800×450.',
  },
  'height-only': {
    title: 'Height Only',
    description:
      'Sets the output height to your target. The width is calculated automatically to preserve the original aspect ratio.',
    example: '1920×1080 → 600 tall becomes 1067×600.',
  },
}

export function ModeSelector({ mode, onChange }: ModeSelectorProps) {
  const [infoMode, setInfoMode] = useState<ResizeMode | null>(null)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2, 0.5rem)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2, 0.5rem)' }}>
        <span
          style={{
            fontSize: 'var(--fs-sm, 0.875rem)',
            color: 'var(--text-dimmed, #a1a1aa)',
            fontWeight: 500,
          }}
        >
          Mode
        </span>
      </div>

      <div style={{ display: 'flex', gap: 'var(--sp-1, 0.25rem)', flexWrap: 'wrap' }}>
        {MODES.map((m) => {
          const active = mode === m.value
          const Icon = m.icon

          return (
            <div key={m.value} style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <button
                type="button"
                onClick={() => onChange(m.value)}
                className="cursor-target"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--sp-1, 0.25rem)',
                  padding: 'var(--sp-1, 0.25rem) var(--sp-3, 0.75rem)',
                  borderRadius: 'var(--radius-full, 9999px)',
                  border: active
                    ? '1px solid var(--color-primary, #a855f7)'
                    : '1px solid var(--border-primary, #2f293a)',
                  background: active ? 'var(--color-primary, #a855f7)' : 'transparent',
                  color: active ? '#fff' : 'var(--text-dimmed, #a1a1aa)',
                  fontSize: 'var(--fs-xs, 0.75rem)',
                  fontWeight: active ? 600 : 400,
                  transition: 'all 0.15s ease',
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
                <Icon size={14} />
                {m.label}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setInfoMode(m.value)
                }}
                
              className="cursor-target"
                aria-label={`Info about ${m.label} mode`}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-dimmed, #a1a1aa)',
                  padding: 2,
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'color 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--color-primary, #a855f7)'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-dimmed, #a1a1aa)'
                }}
              >
                <Info size={12} />
              </button>
            </div>
          )
        })}
      </div>

      {infoMode && (
        <Dialog
          open={infoMode !== null}
          title={MODE_DETAILS[infoMode].title}
          onClose={() => setInfoMode(null)}
        >
          <div
            style={{
              padding: 'var(--sp-6, 1.5rem)',
              maxWidth: '400px',
            }}
          >
            <h3
              style={{
                fontSize: 'var(--fs-lg, 1.125rem)',
                fontWeight: 600,
                color: 'var(--text-primary, #fff)',
                margin: '0 0 var(--sp-3, 0.75rem)',
              }}
            >
              {MODE_DETAILS[infoMode].title}
            </h3>
            <p
              style={{
                fontSize: 'var(--fs-sm, 0.875rem)',
                color: 'var(--text-dimmed, #a1a1aa)',
                lineHeight: 1.6,
                margin: '0 0 var(--sp-3, 0.75rem)',
              }}
            >
              {MODE_DETAILS[infoMode].description}
            </p>
            <div
              style={{
                background: 'var(--bg-hover, #373044)',
                borderRadius: 'var(--radius-md, 0.5rem)',
                padding: 'var(--sp-3, 0.75rem)',
              }}
            >
              <span
                style={{
                  fontSize: 'var(--fs-xs, 0.75rem)',
                  color: 'var(--color-accent, #b497cf)',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                {MODE_DETAILS[infoMode].example}
              </span>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  )
}
