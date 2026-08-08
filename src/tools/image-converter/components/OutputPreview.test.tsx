import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { OutputPreview } from './OutputPreview'
import type { FileState } from '../useConverter'

function doneFile(): FileState {
  return {
    id: 'file-1',
    file: new File([new Uint8Array(8)], 'photo.png', { type: 'image/png' }),
    preview: 'blob:test-1',
    status: 'done',
    output: new Blob(['out'], { type: 'image/jpeg' }),
    filename: 'photo.jpeg',
    metadataLost: true,
    width: 800,
    height: 600,
  }
}

describe('OutputPreview', () => {
  it('renders the converted preview, dimensions, and a download button when done', () => {
    render(<OutputPreview file={doneFile()} />)
    expect(screen.getByAltText('photo.png output')).toBeInTheDocument()
    expect(screen.getByText(/800 × 600/)).toBeInTheDocument()
    expect(screen.getByText(/EXIF\/ICC stripped/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument()
  })

  it('renders nothing for files that are not done', () => {
    const file: FileState = { ...doneFile(), status: 'pending', output: undefined, filename: undefined }
    const { container } = render(<OutputPreview file={file} />)
    expect(container.firstChild).toBeNull()
  })
})
