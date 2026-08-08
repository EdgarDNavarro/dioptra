import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ToolShell } from './ToolShell'
import { getTool } from '../../registry'

const tool = getTool('image-converter')!

describe('ToolShell', () => {
  it('renders the tool name as the page heading', () => {
    render(<ToolShell tool={tool} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Image Converter' })).toBeInTheDocument()
  })

  it('renders children in the work area', () => {
    render(
      <ToolShell tool={tool}>
        <p>Work area content</p>
      </ToolShell>,
    )
    expect(screen.getByText('Work area content')).toBeInTheDocument()
  })

  it('renders a metadata warning when provided and nothing when absent', () => {
    const { rerender } = render(<ToolShell tool={tool} />)
    expect(screen.queryByText(/EXIF\/ICC metadata will be lost/)).not.toBeInTheDocument()

    rerender(<ToolShell tool={tool} metadataWarning={<span>EXIF/ICC metadata will be lost</span>} />)
    expect(screen.getByText('EXIF/ICC metadata will be lost')).toBeInTheDocument()
  })
})
