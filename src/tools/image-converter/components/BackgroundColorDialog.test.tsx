import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BackgroundColorDialog } from './BackgroundColorDialog'

describe('BackgroundColorDialog', () => {
  it('renders nothing while closed', () => {
    render(<BackgroundColorDialog open={false} onResolve={() => {}} onCancel={() => {}} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('names the file and blocks conversion until a color is selected', async () => {
    const user = userEvent.setup()
    const onResolve = vi.fn()
    render(<BackgroundColorDialog open fileName="photo.png" onResolve={onResolve} onCancel={() => {}} />)

    const dialog = screen.getByRole('dialog', { name: 'Choose a background color' })
    expect(dialog).toBeInTheDocument()
    expect(screen.getByText(/photo\.png/)).toBeInTheDocument()

    const convertButton = screen.getByRole('button', { name: 'Convert' })
    expect(convertButton).toBeDisabled()

    await user.click(screen.getByRole('radio', { name: 'White' }))
    expect(screen.getByRole('radio', { name: 'White' })).toHaveAttribute('aria-checked', 'true')
    await user.click(convertButton)
    expect(onResolve).toHaveBeenCalledWith('#ffffff')
  })

  it('resolves with black when the black preset is chosen', async () => {
    const user = userEvent.setup()
    const onResolve = vi.fn()
    render(<BackgroundColorDialog open onResolve={onResolve} onCancel={() => {}} />)

    await user.click(screen.getByRole('radio', { name: 'Black' }))
    await user.click(screen.getByRole('button', { name: 'Convert' }))

    expect(onResolve).toHaveBeenCalledWith('#000000')
  })

  it('cancels without resolving via the cancel button', async () => {
    const user = userEvent.setup()
    const onResolve = vi.fn()
    const onCancel = vi.fn()
    render(<BackgroundColorDialog open onResolve={onResolve} onCancel={onCancel} />)

    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onResolve).not.toHaveBeenCalled()
  })

  it('closes via Escape without resolving', async () => {
    const user = userEvent.setup()
    const onResolve = vi.fn()
    const onCancel = vi.fn()
    render(<BackgroundColorDialog open onResolve={onResolve} onCancel={onCancel} />)

    await user.keyboard('{Escape}')

    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onResolve).not.toHaveBeenCalled()
  })
})
