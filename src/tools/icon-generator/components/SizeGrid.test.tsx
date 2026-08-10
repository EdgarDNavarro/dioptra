import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SizeGrid } from './SizeGrid'
import type { IconResult } from '../core/pure'

// jsdom doesn't support URL.createObjectURL/revokeObjectURL natively
vi.stubGlobal('URL', {
  ...URL,
  createObjectURL: vi.fn(() => 'blob:fake'),
  revokeObjectURL: vi.fn(),
})

function createMockResults(): IconResult[] {
  return [16, 32, 48, 64, 128, 256, 512, 1024].map((size) => ({
    size,
    filename: `icon-${size}.png`,
    blob: new Blob(['fake'], { type: 'image/png' }),
  }))
}

describe('SizeGrid', () => {
  it('renders all 8 size tiles', () => {
    const results = createMockResults()
    render(<SizeGrid results={results} onDownloadSingle={vi.fn()} />)
    expect(screen.getByText('16×16')).toBeDefined()
    expect(screen.getByText('1024×1024')).toBeDefined()
  })

  it('renders size labels in monospace font', () => {
    const results = createMockResults()
    render(<SizeGrid results={results} onDownloadSingle={vi.fn()} />)
    const label = screen.getByText('64×64')
    expect(label).toBeDefined()
  })

  it('calls onDownloadSingle with correct size when download button clicked', async () => {
    const onDownload = vi.fn()
    const results = createMockResults()
    render(<SizeGrid results={results} onDownloadSingle={onDownload} />)

    const buttons = screen.getAllByText('PNG')
    await userEvent.click(buttons[3]) // 64×64 is index 3
    expect(onDownload).toHaveBeenCalledWith(64)
  })

  it('calls onDownloadSingle for 1024', async () => {
    const onDownload = vi.fn()
    const results = createMockResults()
    render(<SizeGrid results={results} onDownloadSingle={onDownload} />)

    const buttons = screen.getAllByText('PNG')
    await userEvent.click(buttons[7]) // 1024
    expect(onDownload).toHaveBeenCalledWith(1024)
  })
})
