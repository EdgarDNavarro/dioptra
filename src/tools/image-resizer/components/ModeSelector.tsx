import { useState } from 'react'
import { Info, Maximize, Crop, StretchHorizontal, ArrowLeftRight, ArrowUpDown } from 'lucide-react'
import { Dialog } from '../../../components/ui/Dialog'
import { Pill } from '../../../components/ui/Pill'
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

const MODE_DETAILS: Record<ResizeMode, { title: string; description: string; example: string }> = {
  fit: {
    title: 'Fit', description: 'Scales the image down to fit entirely within your target dimensions while keeping the original aspect ratio. Any empty space is filled with transparency (PNG) or white (JPEG).',
    example: '1920×1080 → 800×600 becomes 800×450, centered with letterboxing.',
  },
  cover: {
    title: 'Cover', description: 'Scales the image to completely cover the target dimensions, then crops the excess from the center. The result is always exactly the size you specify.',
    example: '1920×1080 → 800×600 becomes 1067×600, cropped to 800×600.',
  },
  stretch: {
    title: 'Stretch', description: 'Stretches the image to fit the exact target dimensions, ignoring the original aspect ratio. This may distort the image.',
    example: '1920×1080 → 800×600 becomes exactly 800×600, stretched.',
  },
  'width-only': {
    title: 'Width Only', description: 'Sets the output width to your target. The height is calculated automatically to preserve the original aspect ratio.',
    example: '1920×1080 → 800 wide becomes 800×450.',
  },
  'height-only': {
    title: 'Height Only', description: 'Sets the output height to your target. The width is calculated automatically to preserve the original aspect ratio.',
    example: '1920×1080 → 600 tall becomes 1067×600.',
  },
}

export function ModeSelector({ mode, onChange }: ModeSelectorProps) {
  const [infoMode, setInfoMode] = useState<ResizeMode | null>(null)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2, 0.5rem)' }}>
      <span style={{ fontSize: 'var(--fs-sm, 0.875rem)', color: 'var(--text-dimmed, #a1a1aa)', fontWeight: 500 }}>
        Mode
      </span>
      <div style={{ display: 'flex', gap: 'var(--sp-1, 0.25rem)', flexWrap: 'wrap', alignItems: 'center' }}>
        {MODES.map((m) => {
          const Icon = m.icon
          return (
            <span key={m.value} style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Pill variant="filled" selected={mode === m.value} onSelect={() => onChange(m.value)}>
                <Icon size={14} />
                {m.label}
              </Pill>
              <button
                type="button" onClick={() => setInfoMode(m.value)}
                aria-label={`Info about ${m.label} mode`}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-dimmed)', cursor: 'pointer', padding: 2, display: 'flex', transition: 'color 0.15s' }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--color-primary)' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-dimmed)' }}
              >
                <Info size={12} />
              </button>
            </span>
          )
        })}
      </div>
      {infoMode && (
        <Dialog open title={MODE_DETAILS[infoMode].title} onClose={() => setInfoMode(null)}>
          <div style={{ padding: 'var(--sp-6)', maxWidth: '400px' }}>
            <h3 style={{ fontSize: 'var(--fs-lg)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 var(--sp-3)' }}>{MODE_DETAILS[infoMode].title}</h3>
            <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-dimmed)', lineHeight: 1.6, margin: '0 0 var(--sp-3)' }}>{MODE_DETAILS[infoMode].description}</p>
            <div style={{ background: 'var(--bg-hover)', borderRadius: 'var(--radius-md)', padding: 'var(--sp-3)' }}>
              <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--color-accent)', fontFamily: 'var(--font-mono)' }}>{MODE_DETAILS[infoMode].example}</span>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  )
}
