import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConversionOptions } from './ConversionOptions'

function renderOptions(props: Partial<Parameters<typeof ConversionOptions>[0]> = {}) {
  return render(
    <ConversionOptions
      targetFormat="png"
      quality={0.92}
      onTargetFormatChange={() => {}}
      onQualityChange={() => {}}
      {...props}
    />,
  )
}

describe('ConversionOptions', () => {
  it('shows the current target format on the select trigger', () => {
    renderOptions({ targetFormat: 'webp' })
    expect(screen.getByRole('button', { name: 'Output format: WebP' })).toBeInTheDocument()
  })

  it('reports a new format selection', async () => {
    const user = userEvent.setup()
    const onTargetFormatChange = vi.fn()
    renderOptions({ onTargetFormatChange })
    await user.click(screen.getByRole('button', { name: 'Output format: PNG' }))
    await user.click(screen.getByRole('option', { name: 'JPEG' }))
    expect(onTargetFormatChange).toHaveBeenCalledWith('jpeg')
  })

  it('offers AVIF as a disabled option with an explanatory tooltip', async () => {
    const user = userEvent.setup()
    const onTargetFormatChange = vi.fn()
    renderOptions({ onTargetFormatChange })
    await user.click(screen.getByRole('button', { name: 'Output format: PNG' }))
    const avif = screen.getByRole('option', { name: /AVIF/ })
    expect(avif).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText(/requires a supporting browser/)).toBeInTheDocument()
    await user.click(avif)
    expect(onTargetFormatChange).not.toHaveBeenCalled()
  })

  it('enables AVIF as a selectable option when the browser supports it', async () => {
    const user = userEvent.setup()
    const onTargetFormatChange = vi.fn()
    renderOptions({ onTargetFormatChange, avifEnabled: true })
    await user.click(screen.getByRole('button', { name: 'Output format: PNG' }))
    const avif = screen.getByRole('option', { name: 'AVIF' })
    expect(avif).toHaveAttribute('aria-disabled', 'false')
    await user.click(avif)
    expect(onTargetFormatChange).toHaveBeenCalledWith('avif')
  })

  it('shows a quality slider for lossy formats and reflects the current value', () => {
    const onQualityChange = vi.fn()
    renderOptions({ targetFormat: 'jpeg', quality: 0.92, onQualityChange })
    const slider = screen.getByRole('slider', { name: 'Quality' })
    expect(slider).toHaveValue('0.92')
    expect(screen.getByText('92%')).toBeInTheDocument()
    fireEvent.change(slider, { target: { value: '0.5' } })
    expect(onQualityChange).toHaveBeenCalledWith(0.5)
  })

  it('hides the slider for PNG and explains that quality is ignored', () => {
    renderOptions({ targetFormat: 'png' })
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
    expect(screen.getByText(/PNG is lossless/)).toBeInTheDocument()
  })
})
