import type { ReactNode } from 'react'

export type PillVariant = 'filled' | 'outline' | 'chip'

interface PillProps {
  selected?: boolean
  disabled?: boolean
  hint?: string
  onSelect: () => void
  'aria-label'?: string
  children: ReactNode
  variant?: PillVariant
}

export function Pill({
  selected = false,
  disabled = false,
  hint,
  onSelect,
  'aria-label': ariaLabel,
  children,
  variant = 'outline',
}: PillProps) {
  const classNames = [
    'pill',
    `pill--${variant}`,
    selected ? 'pill--selected' : '',
    disabled ? 'pill--disabled' : '',
    'cursor-target',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className="pill__wrapper">
      <button
        type="button"
        className={classNames}
        role="button"
        aria-pressed={selected}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={onSelect}
      >
        {children}
      </button>
      {hint && <span className="pill__hint">{hint}</span>}
    </span>
  )
}
