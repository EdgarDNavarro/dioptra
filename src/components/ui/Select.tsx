import { useEffect, useRef, useState } from 'react'
import { Tooltip } from './Tooltip'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
  /** Tooltip text shown for disabled options (e.g. AVIF capability gating). */
  hint?: string
}

interface SelectProps {
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  disabled?: boolean
}

export function Select({ label, value, options, onChange, disabled }: SelectProps) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const selected = options.find((option) => option.value === value)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function choose(option: SelectOption) {
    if (option.disabled) return
    onChange(option.value)
    setOpen(false)
  }

  const triggerLabel = `${label}: ${selected?.label ?? ''}`

  return (
    <div className="select" ref={rootRef}>
      <button
        type="button"
        className="select__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
      >
        {triggerLabel}
      </button>
      {open && (
        <ul className="select__listbox" role="listbox" aria-label={label}>
          {options.map((option) => (
            <li
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              aria-disabled={option.disabled ?? false}
              className={`select__option${option.value === value ? ' select__option--selected' : ''}`}
              onClick={() => choose(option)}
            >
              {option.disabled && option.hint ? (
                <Tooltip label={option.hint}>{option.label}</Tooltip>
              ) : (
                option.label
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
