import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Badge } from './Badge'
import { Button } from './Button'
import { Card } from './Card'
import { Dialog } from './Dialog'
import { Select } from './Select'
import { Slider } from './Slider'
import { Spinner } from './Spinner'
import { Tooltip } from './Tooltip'

describe('Button', () => {
  it('renders its label and fires onClick', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(<Button onClick={onClick}>Convert</Button>)
    await user.click(screen.getByRole('button', { name: 'Convert' }))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('renders a disabled state that blocks clicks', async () => {
    const onClick = vi.fn()
    const user = userEvent.setup()
    render(
      <Button onClick={onClick} disabled>
        Convert
      </Button>,
    )
    const button = screen.getByRole('button', { name: 'Convert' })
    expect(button).toBeDisabled()
    await user.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })
})

describe('Card', () => {
  it('renders its content', () => {
    render(
      <Card>
        <h3>Limits</h3>
        <p>50 MB per file</p>
      </Card>,
    )
    expect(screen.getByRole('heading', { name: 'Limits' })).toBeInTheDocument()
    expect(screen.getByText('50 MB per file')).toBeInTheDocument()
  })
})

describe('Badge', () => {
  it('renders its content with an explicit tone', () => {
    render(<Badge tone="pro">Pro</Badge>)
    expect(screen.getByText('Pro')).toBeInTheDocument()
  })

  it('defaults to the neutral tone and still renders its content', () => {
    render(<Badge>Beta</Badge>)
    expect(screen.getByText('Beta')).toBeInTheDocument()
  })
})

describe('Spinner', () => {
  it('exposes a loading status with its default label', () => {
    render(<Spinner />)
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
  })

  it('uses a custom label when provided', () => {
    render(<Spinner label="Converting" />)
    expect(screen.getByRole('status', { name: 'Converting' })).toBeInTheDocument()
  })
})

describe('Slider', () => {
  it('renders a labeled range input reflecting the current value', () => {
    render(
      <Slider label="Quality" min={0} max={1} step={0.01} value={0.5} onChange={() => {}} />,
    )
    const slider = screen.getByRole('slider', { name: 'Quality' })
    expect(slider).toHaveValue('0.5')
    expect(slider).not.toBeDisabled()
  })

  it('fires onChange with the numeric value on input', () => {
    const onChange = vi.fn()
    render(<Slider label="Quality" min={0} max={1} step={0.01} value={0.92} onChange={onChange} />)
    fireEvent.change(screen.getByRole('slider', { name: 'Quality' }), {
      target: { value: '0.5' },
    })
    expect(onChange).toHaveBeenCalledWith(0.5)
  })

  it('shows the value label and renders disabled when blocked', () => {
    render(
      <Slider
        label="Quality"
        min={0}
        max={1}
        step={0.01}
        value={0.82}
        valueLabel="82%"
        disabled
        onChange={() => {}}
      />,
    )
    expect(screen.getByText('82%')).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'Quality' })).toBeDisabled()
  })
})

describe('Select', () => {
  const options = [
    { value: 'png', label: 'PNG' },
    { value: 'jpeg', label: 'JPEG' },
    { value: 'avif', label: 'AVIF', disabled: true, hint: 'Needs a supporting browser' },
  ]

  it('renders the selected option as its trigger label', () => {
    render(<Select label="Format" value="jpeg" options={options} onChange={() => {}} />)
    expect(screen.getByRole('button', { name: 'Format: JPEG' })).toBeInTheDocument()
  })

  it('opens the listbox and calls onChange with the chosen option', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Select label="Format" value="png" options={options} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Format: PNG' }))
    const webpEntry = screen.getByRole('option', { name: 'PNG' })
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    await user.click(webpEntry)
    expect(onChange).toHaveBeenCalledWith('png')
  })

  it('renders disabled options as unselectable with an explanatory hint', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Select label="Format" value="png" options={options} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Format: PNG' }))
    const avif = screen.getByRole('option', { name: /AVIF/ })
    expect(avif).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('Needs a supporting browser')).toBeInTheDocument()
    await user.click(avif)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('closes the listbox when Escape is pressed', async () => {
    const user = userEvent.setup()
    render(<Select label="Format" value="png" options={options} onChange={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Format: PNG' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})

describe('Tooltip', () => {
  it('wraps its children and exposes the label as a tooltip', () => {
    render(<Tooltip label="Needs a supporting browser">AVIF</Tooltip>)
    expect(screen.getByText('AVIF')).toBeInTheDocument()
    expect(screen.getByRole('tooltip')).toHaveTextContent('Needs a supporting browser')
  })
})

describe('Dialog', () => {
  it('renders nothing while closed', () => {
    render(
      <Dialog open={false} title="Choose background" onClose={() => {}}>
        <p>Content</p>
      </Dialog>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders a titled modal with its content when open', () => {
    render(
      <Dialog open title="Choose background" onClose={() => {}}>
        <p>Pick a color</p>
      </Dialog>,
    )
    const dialog = screen.getByRole('dialog', { name: 'Choose background' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(screen.getByText('Pick a color')).toBeInTheDocument()
  })

  it('calls onClose on Escape and on overlay click', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Dialog open title="Choose background" onClose={onClose}>
        <p>Pick a color</p>
      </Dialog>,
    )
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledTimes(1)
    await user.click(screen.getByTestId('dialog-overlay'))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
