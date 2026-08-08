import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FileList, formatFileSize } from './FileList'
import type { FileState } from '../useConverter'

function fileState(overrides: Partial<FileState> & { name: string }): FileState {
  return {
    id: overrides.id ?? 'file-1',
    file: new File([new Uint8Array(2048)], overrides.name, { type: 'image/png' }),
    preview: 'blob:test-1',
    status: 'pending',
    ...overrides,
  }
}

describe('formatFileSize', () => {
  it('formats bytes, kilobytes, and megabytes', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(2048)).toBe('2.0 KB')
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB')
  })
})

describe('FileList', () => {
  it('renders a status card with thumbnail, name, size, and format', () => {
    render(<FileList files={[fileState({ name: 'photo.png', status: 'done' })]} onRemove={() => {}} />)
    expect(screen.getByText('photo.png')).toBeInTheDocument()
    expect(screen.getByText(/2\.0 KB · PNG/)).toBeInTheDocument()
    expect(screen.getByAltText('photo.png')).toHaveAttribute('src', 'blob:test-1')
    expect(screen.getByText('Done')).toBeInTheDocument()
  })

  it('maps every status to a visible label', () => {
    const statuses: FileState['status'][] = [
      'pending',
      'decoding',
      'encoding',
      'needs-background',
      'done',
      'error',
    ]
    const files = statuses.map((status, index) =>
      fileState({ id: `f${index}`, name: `f${index}.png`, status }),
    )
    render(<FileList files={files} onRemove={() => {}} />)
    for (const label of ['Pending', 'Decoding', 'Encoding', 'Background needed', 'Done', 'Error']) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
  })

  it('removes a file via its remove button', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<FileList files={[fileState({ name: 'photo.png' })]} onRemove={onRemove} />)
    await user.click(screen.getByRole('button', { name: 'Remove photo.png' }))
    expect(onRemove).toHaveBeenCalledWith('file-1')
  })

  it('shows the per-file error message', () => {
    render(
      <FileList
        files={[
          fileState({
            name: 'bad.png',
            status: 'error',
            error: 'could not decode image — the file may be corrupt or unsupported',
          }),
        ]}
        onRemove={() => {}}
      />,
    )
    expect(screen.getByText(/could not decode image/)).toBeInTheDocument()
  })

  it('shows an empty state message when there are no files', () => {
    render(<FileList files={[]} onRemove={() => {}} />)
    expect(screen.getByText('No files yet — drop images above to get started')).toBeInTheDocument()
  })
})
