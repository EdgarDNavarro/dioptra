import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Badge } from './Badge'
import { Button } from './Button'
import { Card } from './Card'
import { Spinner } from './Spinner'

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
