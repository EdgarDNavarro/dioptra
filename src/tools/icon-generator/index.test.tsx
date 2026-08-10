import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { IconGeneratorPage } from './index'

// Mock heic2any
vi.mock('../image-converter/core/heic', () => ({
  convertHeic: vi.fn().mockResolvedValue(new Blob(['png'], { type: 'image/png' })),
}))

// Mock fancy cursor — it uses gsap/Canvas which jsdom doesn't have
vi.mock('../../components/target-cursor/TargetCursor', () => ({
  default: () => null,
}))

// jsdom stubs
vi.stubGlobal('URL', {
  ...URL,
  createObjectURL: vi.fn(() => 'blob:fake'),
  revokeObjectURL: vi.fn(),
})

function createMockAdapter() {
  return {
    decode: vi.fn().mockResolvedValue({
      naturalWidth: 1024,
      naturalHeight: 1024,
    } as HTMLImageElement),
    cropToSquare: vi.fn().mockResolvedValue({
      width: 1024,
      height: 1024,
      data: new Uint8ClampedArray(1024 * 1024 * 4),
      colorSpace: 'srgb',
    } as ImageData),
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
    expect(screen.getByText('Drop an image or click to browse')).toBeDefined()
  })

  it('shows supported formats hint', () => {
    render(<IconGeneratorPage adapter={adapter} />)
    expect(screen.getByText(/PNG, JPEG, WebP, AVIF, HEIC/)).toBeDefined()
  })

  it('renders hidden file input', () => {
    render(<IconGeneratorPage adapter={adapter} />)
    const input = document.querySelector('input[type="file"]')
    expect(input).not.toBeNull()
    expect(input!.getAttribute('accept')).toContain('image/png')
  })
})
