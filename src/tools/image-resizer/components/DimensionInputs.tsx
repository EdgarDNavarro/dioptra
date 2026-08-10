import { ArrowLeftRight } from 'lucide-react'
import { DIMENSION_PRESETS, MAX_DIMENSION, MIN_DIMENSION } from '../core/pure'
import type { DimensionPreset } from '../core/pure'

interface DimensionInputsProps {
  width: number
  height: number
  onChange: (width: number, height: number) => void
  error?: string | null
}

export function DimensionInputs({ width, height, onChange, error }: DimensionInputsProps) {
  const handlePreset = (preset: DimensionPreset) => {
    onChange(preset.w, preset.h)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2, 0.5rem)' }}>
      <span
        style={{
          fontSize: 'var(--fs-sm, 0.875rem)',
          color: 'var(--text-dimmed, #a1a1aa)',
          fontWeight: 500,
        }}
      >
        Dimensions
      </span>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2, 0.5rem)' }}>
        <input
          type="number"
          min={MIN_DIMENSION}
          max={MAX_DIMENSION}
          value={width || ''}
          placeholder="Width"
          className="cursor-target"
          onChange={(e) => onChange(Number(e.target.value), height)}
          style={{
            width: '100px',
            padding: 'var(--sp-2, 0.5rem) var(--sp-3, 0.75rem)',
            background: 'var(--bg-card, #1b1722)',
            border: `1px solid ${error ? '#f87171' : 'var(--border-primary, #2f293a)'}`,
            borderRadius: 'var(--radius-md, 0.5rem)',
            color: 'var(--text-primary, #fff)',
            fontSize: 'var(--fs-sm, 0.875rem)',
            fontFamily: 'var(--font-mono)',
            outline: 'none',
            transition: 'border-color 0.15s',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-primary, #a855f7)'
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = error ? '#f87171' : 'var(--border-primary, #2f293a)'
          }}
        />

        <span style={{ color: 'var(--text-dimmed, #a1a1aa)', fontSize: 'var(--fs-sm, 0.875rem)' }}>×</span>

        <input
          type="number"
          min={MIN_DIMENSION}
          max={MAX_DIMENSION}
          value={height || ''}
          placeholder="Height"
          className="cursor-target"
          onChange={(e) => onChange(width, Number(e.target.value))}
          style={{
            width: '100px',
            padding: 'var(--sp-2, 0.5rem) var(--sp-3, 0.75rem)',
            background: 'var(--bg-card, #1b1722)',
            border: `1px solid ${error ? '#f87171' : 'var(--border-primary, #2f293a)'}`,
            borderRadius: 'var(--radius-md, 0.5rem)',
            color: 'var(--text-primary, #fff)',
            fontSize: 'var(--fs-sm, 0.875rem)',
            fontFamily: 'var(--font-mono)',
            outline: 'none',
            transition: 'border-color 0.15s',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = 'var(--color-primary, #a855f7)'
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = error ? '#f87171' : 'var(--border-primary, #2f293a)'
          }}
        />

        <button
          className="cursor-target"
          type="button"
          onClick={() => onChange(height, width)}
          aria-label="Swap width and height"
          title="Swap dimensions"
          style={{
            background: 'transparent',
            border: '1px solid var(--border-primary, #2f293a)',
            borderRadius: 'var(--radius-md, 0.5rem)',
            color: 'var(--text-dimmed, #a1a1aa)',
            cursor: 'pointer',
            padding: 'var(--sp-2, 0.5rem)',
            display: 'flex',
            alignItems: 'center',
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
          <ArrowLeftRight size={14} />
        </button>
      </div>

      {error && (
        <span style={{ fontSize: 'var(--fs-xs, 0.75rem)', color: '#f87171' }}>{error}</span>
      )}

      <div style={{ display: 'flex', gap: 'var(--sp-1, 0.25rem)', flexWrap: 'wrap' }}>
        {DIMENSION_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => handlePreset(preset)}
            className="cursor-target"
            style={{
              padding: 'var(--sp-1, 0.25rem) var(--sp-2, 0.5rem)',
              borderRadius: 'var(--radius-full, 9999px)',
              border: '1px solid var(--border-primary, #2f293a)',
              background: 'transparent',
              color: 'var(--text-dimmed, #a1a1aa)',
              fontSize: 'var(--fs-xs, 0.75rem)',
              fontFamily: 'var(--font-mono)',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-primary, #a855f7)'
              e.currentTarget.style.color = 'var(--color-primary, #a855f7)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-primary, #2f293a)'
              e.currentTarget.style.color = 'var(--text-dimmed, #a1a1aa)'
            }}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  )
}
