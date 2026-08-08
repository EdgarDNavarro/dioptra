import { Select } from '../../../components/ui/Select'
import { Slider } from '../../../components/ui/Slider'
import { SUPPORTED_OUTPUT_FORMATS } from '../core/pure'
import type { OutputFormat } from '../core/pure'

interface ConversionOptionsProps {
  targetFormat: OutputFormat
  quality: number
  onTargetFormatChange: (format: OutputFormat) => void
  onQualityChange: (quality: number) => void
  /** Capability gate: AVIF is selectable only when the browser can encode it. */
  avifEnabled?: boolean
  disabled?: boolean
}

const FORMAT_LABELS: Record<OutputFormat, string> = {
  png: 'PNG',
  jpeg: 'JPEG',
  webp: 'WebP',
  avif: 'AVIF',
}

/** AVIF is capability-gated: disabled with an explanatory tooltip (spec scenario). */
const AVIF_HINT = 'AVIF requires a supporting browser'

export function ConversionOptions({
  targetFormat,
  quality,
  onTargetFormatChange,
  onQualityChange,
  avifEnabled = false,
  disabled,
}: ConversionOptionsProps) {
  const options = SUPPORTED_OUTPUT_FORMATS.map((format) => ({
    value: format,
    label: FORMAT_LABELS[format],
    ...(format === 'avif' && !avifEnabled ? { disabled: true, hint: AVIF_HINT } : {}),
  }))

  return (
    <div className="conversion-options">
      <Select
        label="Output format"
        value={targetFormat}
        options={options}
        disabled={disabled}
        onChange={(value) => onTargetFormatChange(value as OutputFormat)}
      />
      {targetFormat === 'png' ? (
        <p className="conversion-options__note">PNG is lossless — quality is ignored</p>
      ) : (
        <Slider
          label="Quality"
          min={0}
          max={1}
          step={0.01}
          value={quality}
          valueLabel={`${Math.round(quality * 100)}%`}
          disabled={disabled}
          onChange={onQualityChange}
        />
      )}
    </div>
  )
}
