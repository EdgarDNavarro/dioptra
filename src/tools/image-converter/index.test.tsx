import { describe, expect, it, vi, beforeEach } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConverterPage } from './index'
import type { CanvasSource } from './core/canvas'
import { convertHeic } from './core/heic'
import { MAX_FILE_SIZE } from './core/limits'
import type { EncodeOptions } from './core/pure'
import { createZip } from './core/zip'
import { detectAvifSupport } from './core/capabilities'

vi.mock('./core/heic', () => ({
  convertHeic: vi.fn(async () => new Blob(['heic-png'], { type: 'image/png' })),
}))

vi.mock('./core/capabilities', () => ({
  detectAvifSupport: vi.fn(async () => true),
}))

vi.mock('./core/zip', () => ({
  createZip: vi.fn(),
}))

vi.mock('../../components/target-cursor/TargetCursor', () => ({
  default: () => null,
}))

vi.mock('../../components/depth-carousel/DepthCarousel', () => ({
  default: ({ items }: any) => <div data-testid="carousel">{items?.length || 0}</div>,
}))

vi.mock('../../components/elastic-slider/ElasticSlider', () => ({
  default: ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
    <input
      type="range"
      data-testid="elastic-slider"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      min={0}
      max={100}
    />
  ),
}))

function pngFile(name = 'photo.png', size = 8): File {
  return new File([new Uint8Array(size)], name, { type: 'image/png' })
}

function makeSource(hasAlpha = false): CanvasSource {
  return { canvas: {} as HTMLCanvasElement, width: 100, height: 100, hasAlpha }
}

function makeAdapter(opts: { hasAlpha?: boolean; failFile?: string } = {}) {
  const decode = vi.fn(async (blob: Blob): Promise<CanvasSource> => {
    if (opts.failFile && (blob as File).name === opts.failFile) throw new Error('decode failed')
    return makeSource(opts.hasAlpha ?? false)
  })
  const encode = vi.fn(
    async (_source: CanvasSource, _options: EncodeOptions): Promise<Blob> =>
      new Blob(['out'], { type: 'image/jpeg' }),
  )
  return { adapter: { decode, encode }, decode, encode }
}

function makeGatedAdapter() {
  const gates: Array<() => void> = []
  const decode = vi.fn(
    () =>
      new Promise<CanvasSource>((resolve) => {
        gates.push(() => resolve(makeSource(false)))
      }),
  )
  const encode = vi.fn(
    async (_source: CanvasSource, _options: EncodeOptions): Promise<Blob> =>
      new Blob(['out'], { type: 'image/jpeg' }),
  )
  return { adapter: { decode, encode }, gates }
}

function dropFiles(files: File[]) {
  fireEvent.drop(screen.getByRole('button', { name: 'Add images' }), { dataTransfer: { files } })
}

async function selectJpeg() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'JPEG' }))
}

describe('ConverterPage wiring', () => {
  beforeEach(() => {
    vi.mocked(createZip).mockResolvedValue(new Blob(['zip'], { type: 'application/zip' }))
  })

  it('renders the page skeleton with empty states and a disabled Convert button', () => {
    render(<ConverterPage adapter={makeAdapter().adapter} />)
    expect(screen.getByRole('button', { name: 'Add images' })).toBeInTheDocument()
    expect(screen.getByText('No files added')).toBeInTheDocument()
    expect(screen.getByText('No files yet — drop images above to get started')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Convert' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'PNG' })).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('converts dropped files sequentially to done outputs', async () => {
    render(<ConverterPage adapter={makeAdapter().adapter} />)
    dropFiles([pngFile('a.png'), pngFile('b.png')])

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Convert' }))

    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(2))
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Download' })).toHaveLength(2)
  })

  it('shows a progress bar and skeleton while converting, then hides them', async () => {
    const { adapter, gates } = makeGatedAdapter()
    render(<ConverterPage adapter={adapter} />)
    dropFiles([pngFile('a.png'), pngFile('b.png')])

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Convert' }))

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
    expect(screen.getByRole('status', { name: 'Converting…' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Abort' })).toBeInTheDocument()

    await act(async () => {
      gates[0]()
    })
    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(1))
    expect(screen.queryByRole('status', { name: 'Converting…' })).not.toBeInTheDocument()

    await act(async () => {
      gates[1]()
    })
    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(2))
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('aborts a running batch, keeping completed and in-flight files', async () => {
    const { adapter, gates } = makeGatedAdapter()
    render(<ConverterPage adapter={adapter} />)
    dropFiles([pngFile('a.png'), pngFile('b.png'), pngFile('c.png')])

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Convert' }))
    await act(async () => {
      gates[0]()
    })
    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(1))

    await user.click(screen.getByRole('button', { name: 'Abort' }))
    await act(async () => {
      gates[1]()
    })

    await waitFor(() => expect(screen.getByRole('button', { name: 'Convert' })).toBeEnabled())
    expect(screen.getAllByText('Done')).toHaveLength(2)
    expect(screen.getAllByText('Pending')).toHaveLength(1)
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('pauses on alpha→opaque and auto-resolves with the selected background color', async () => {
    const { adapter, encode } = makeAdapter({ hasAlpha: true })
    render(<ConverterPage adapter={adapter} />)
    await selectJpeg()
    dropFiles([pngFile('transparent.png')])

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Convert' }))

    // Background auto-resolves with the selected color (default white)
    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(1))
    expect(encode).toHaveBeenCalledTimes(1)
    expect(encode.mock.calls[0][1]).toMatchObject({ mimeType: 'image/jpeg', backgroundColor: '#ffffff' })
  })

  it('keeps alpha for WebP without prompting for a background color', async () => {
    const { adapter, encode } = makeAdapter({ hasAlpha: true })
    render(<ConverterPage adapter={adapter} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'WebP' }))
    dropFiles([pngFile('transparent.png')])

    await user.click(screen.getByRole('button', { name: 'Convert' }))

    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(1))
    expect(encode.mock.calls[0][1]).toMatchObject({ mimeType: 'image/webp' })
    expect(encode.mock.calls[0][1].backgroundColor).toBeUndefined()
  })

  it('shows an error card for a corrupt file and continues the batch', async () => {
    const { adapter } = makeAdapter({ failFile: 'b.png' })
    render(<ConverterPage adapter={adapter} />)
    dropFiles([pngFile('a.png'), pngFile('b.png'), pngFile('c.png')])

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Convert' }))

    await screen.findByText(/could not decode image/)
    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(2))
    expect(screen.getByText('Error')).toBeInTheDocument()
  })

  it('rejects an oversized file immediately with a clear message', () => {
    render(<ConverterPage adapter={makeAdapter().adapter} />)
    const huge = new File([new ArrayBuffer(MAX_FILE_SIZE + 1)], 'huge.png', { type: 'image/png' })
    dropFiles([huge])

    expect(screen.getByRole('alert')).toHaveTextContent('file exceeds 50 MB limit')
    expect(screen.getByText('No files added')).toBeInTheDocument()
  })

  it('converts HEIC files through the heic2any boundary before the canvas stage', async () => {
    const { adapter, decode } = makeAdapter()
    render(<ConverterPage adapter={adapter} />)
    const heic = new File([new Uint8Array(8)], 'photo.heic', { type: 'image/heic' })
    dropFiles([heic])

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Convert' }))

    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(1))
    expect(convertHeic).toHaveBeenCalledWith(heic)
    expect(decode).toHaveBeenCalledTimes(1)
  })

  it('enables the AVIF option when the browser supports it', async () => {
    render(<ConverterPage adapter={makeAdapter().adapter} />)

    const avif = await screen.findByRole('button', { name: 'AVIF' })
    expect(avif).not.toBeDisabled()
    await userEvent.setup().click(avif)
    expect(screen.getByRole('button', { name: 'AVIF' })).toBeInTheDocument()
  })

  it('keeps AVIF disabled when the browser does not support it', async () => {
    vi.mocked(detectAvifSupport).mockResolvedValueOnce(false)
    render(<ConverterPage adapter={makeAdapter().adapter} />)

    const avif = await screen.findByRole('button', { name: /AVIF/ })
    expect(avif).toBeDisabled()
    expect(avif).toHaveAttribute('title', 'AVIF requires a supporting browser')
  })

  it('packages done outputs into a zip and downloads it on demand', async () => {
    const zipBlob = new Blob(['zip'], { type: 'application/zip' })
    vi.mocked(createZip).mockResolvedValue(zipBlob)
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:zip-1')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    render(<ConverterPage adapter={makeAdapter().adapter} />)
    dropFiles([pngFile('a.png'), pngFile('b.png')])

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Convert' }))
    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(2))
    const allButton = screen.getByRole('button', { name: 'Download All (ZIP)' })
    await user.click(allButton)

    expect(createZip).toHaveBeenCalledWith([
      expect.objectContaining({ name: 'a.png' }),
      expect.objectContaining({ name: 'b.png' }),
    ])
    expect(createObjectURL).toHaveBeenCalledWith(zipBlob)
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:zip-1')

    createObjectURL.mockRestore()
    revokeObjectURL.mockRestore()
    clickSpy.mockRestore()
  })

  it('shows the packaging state while the zip is being generated', async () => {
    vi.mocked(createZip).mockReturnValue(new Promise(() => {}))
    render(<ConverterPage adapter={makeAdapter().adapter} />)
    dropFiles([pngFile('a.png')])

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Convert' }))

    await waitFor(() => expect(screen.getAllByText('Done')).toHaveLength(1))
    expect(await screen.findByRole('button', { name: 'Packaging…' })).toBeInTheDocument()
  })

  it('clears the batch back to the empty state', async () => {
    render(<ConverterPage adapter={makeAdapter().adapter} />)
    dropFiles([pngFile('a.png')])
    expect(screen.getByRole('button', { name: 'Convert' })).toBeEnabled()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Clear all' }))

    expect(screen.getByText('No files added')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Convert' })).toBeDisabled()
  })
})
