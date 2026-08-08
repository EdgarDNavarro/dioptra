import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DropZone } from './DropZone'

function pngFile(name = 'photo.png'): File {
  return new File([new Uint8Array(8)], name, { type: 'image/png' })
}

describe('DropZone', () => {
  it('shows an empty state and the current file count', () => {
    const { rerender } = render(<DropZone onAddFiles={() => {}} fileCount={0} />)
    expect(screen.getByText('No files added')).toBeInTheDocument()
    rerender(<DropZone onAddFiles={() => {}} fileCount={1} />)
    expect(screen.getByText('1 file added')).toBeInTheDocument()
    rerender(<DropZone onAddFiles={() => {}} fileCount={2} />)
    expect(screen.getByText('2 files added')).toBeInTheDocument()
  })

  it('opens the file picker when clicked', async () => {
    const user = userEvent.setup()
    const clickSpy = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {})
    render(<DropZone onAddFiles={() => {}} fileCount={0} />)

    await user.click(screen.getByRole('button', { name: 'Add images' }))

    expect(clickSpy).toHaveBeenCalledTimes(1)
    clickSpy.mockRestore()
  })

  it('forwards dropped image files to onAddFiles', () => {
    const onAddFiles = vi.fn()
    render(<DropZone onAddFiles={onAddFiles} fileCount={0} />)

    fireEvent.drop(screen.getByRole('button', { name: 'Add images' }), {
      dataTransfer: { files: [pngFile('a.png'), pngFile('b.png')] },
    })

    expect(onAddFiles).toHaveBeenCalledTimes(1)
    expect(onAddFiles.mock.calls[0][0].map((file: File) => file.name)).toEqual(['a.png', 'b.png'])
  })

  it('filters unsupported formats and reports skipped files', () => {
    const onAddFiles = vi.fn()
    render(<DropZone onAddFiles={onAddFiles} fileCount={0} />)

    fireEvent.drop(screen.getByRole('button', { name: 'Add images' }), {
      dataTransfer: {
        files: [pngFile('a.png'), new File([], 'notes.txt', { type: 'text/plain' })],
      },
    })

    expect(onAddFiles.mock.calls[0][0].map((file: File) => file.name)).toEqual(['a.png'])
    expect(screen.getByText(/1 unsupported/)).toBeInTheDocument()
  })

  it('shows a release prompt while dragging', () => {
    render(<DropZone onAddFiles={() => {}} fileCount={0} />)
    const zone = screen.getByRole('button', { name: 'Add images' })

    fireEvent.dragOver(zone)
    expect(screen.getByText('Release to add files')).toBeInTheDocument()

    fireEvent.dragLeave(zone)
    expect(screen.getByText(/drag images here or click to browse/i)).toBeInTheDocument()
  })

  it('ignores drops when disabled', () => {
    const onAddFiles = vi.fn()
    render(<DropZone onAddFiles={onAddFiles} fileCount={0} disabled />)

    fireEvent.drop(screen.getByRole('button', { name: 'Add images' }), {
      dataTransfer: { files: [pngFile('a.png')] },
    })

    expect(onAddFiles).not.toHaveBeenCalled()
  })
})
