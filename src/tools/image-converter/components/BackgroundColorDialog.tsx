import { useState } from 'react'
import { Button } from '../../../components/ui/Button'
import { Dialog } from '../../../components/ui/Dialog'

/** Presets offered when flattening alpha onto an opaque background. */
export const PRESET_BACKGROUNDS = [
  { label: 'White', value: '#ffffff' },
  { label: 'Black', value: '#000000' },
  { label: 'Gray', value: '#808080' },
] as const

interface BackgroundColorDialogProps {
  open: boolean
  fileName?: string
  onResolve: (color: string) => void
  onCancel: () => void
}

/** Alpha→no-alpha prompt: conversion must not proceed without a selection (spec). */
export function BackgroundColorDialog({ open, fileName, onResolve, onCancel }: BackgroundColorDialogProps) {
  const [selected, setSelected] = useState<string>()

  return (
    <Dialog open={open} title="Choose a background color" onClose={onCancel}>
      <p className="dialog__body">
        {fileName ?? 'This file'} has transparency. Converting to an opaque format replaces
        transparent pixels with a background color.
      </p>
      <div className="bg-swatches" role="radiogroup" aria-label="Background color">
        {PRESET_BACKGROUNDS.map((swatch) => (
          <button
            key={swatch.value}
            type="button"
            role="radio"
            aria-checked={selected === swatch.value}
            aria-label={swatch.label}
            className={`bg-swatch${selected === swatch.value ? ' bg-swatch--selected' : ''}`}
            style={{ background: swatch.value }}
            onClick={() => setSelected(swatch.value)}
          >
            {swatch.label}
          </button>
        ))}
      </div>
      <div className="dialog__actions">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={selected === undefined} onClick={() => selected && onResolve(selected)}>
          Convert
        </Button>
      </div>
    </Dialog>
  )
}
