import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { IconGeneratorPage } from './index'

vi.mock('../image-converter/core/heic', () => ({
  convertHeic: vi.fn().mockResolvedValue(new Blob(['png'], { type: 'image/png' })),
}))

vi.stubGlobal('URL', {
  ...URL,
  createObjectURL: vi.fn(() => 'blob:fake'),
  revokeObjectURL: vi.fn(),
})

function createMockAdapter() {
  return {
    decode: vi.fn().mockResolvedValue({ naturalWidth: 1024, naturalHeight: 1024 } as HTMLImageElement),
    cropToSquare: vi.fn().mockResolvedValue({ width: 1024, height: 1024, data: new Uint8ClampedArray(1024 * 1024 * 4), colorSpace: 'srgb' } as ImageData),
    resizeTo: vi.fn().mockResolvedValue(new Blob(['fake-png'], { type: 'image/png' })),
  }
}

describe('IconGeneratorPage', () => {
  let adapter: ReturnType<typeof createMockAdapter>

  beforeEach(() => {
    adapter = createMockAdapter()
  })

  it('renders upload area in idle state', () => {
    render(<IconGeneratorPage adapter={adapter} />)
    expect(screen.getByText(/Drag images here or click to browse/)).toBeDefined()
  })

  it('renders hidden file input', () => {
    render(<IconGeneratorPage adapter={adapter} />)
    const input = document.querySelector('input[type="file"]')
    expect(input).not.toBeNull()
  })
})
