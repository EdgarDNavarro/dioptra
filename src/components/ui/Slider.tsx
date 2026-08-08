interface SliderProps {
  label: string
  min: number
  max: number
  step: number
  value: number
  onChange: (value: number) => void
  valueLabel?: string
  disabled?: boolean
}

export function Slider({ label, min, max, step, value, onChange, valueLabel, disabled }: SliderProps) {
  return (
    <label className="slider">
      <span className="slider__row">
        <span className="slider__label">{label}</span>
        {valueLabel !== undefined && <span className="slider__value">{valueLabel}</span>}
      </span>
      <input
        className="slider__input"
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}
