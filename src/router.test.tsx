import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { routes } from './router'
import { ThemeProvider } from './providers/ThemeProvider'
import { PlanProvider } from './providers/PlanProvider'

vi.mock('./components/balatro/Balatro', () => ({
  default: () => null,
}))
vi.mock('./components/molten-metal/MoltenMetal', () => ({
  default: () => null,
}))
vi.mock('./components/topography/Topography', () => ({
  default: () => null,
}))
vi.mock('./components/stroke-text/StrokeText', () => ({
  default: () => null,
}))
vi.mock('./components/tools-menu/ToolsMenu', () => ({
  ToolsMenu: () => null,
}))
vi.mock('./components/target-cursor/TargetCursor', () => ({
  default: () => null,
}))

// The lazy converter page imports heic2any, which references `Worker` at
// import time (absent in jsdom); stub the HEIC and AVIF-probe boundaries so
// the routing tests exercise the real page module.
vi.mock('./tools/image-converter/core/heic', () => ({
  convertHeic: vi.fn(async () => new Blob(['heic-png'], { type: 'image/png' })),
}))
vi.mock('./tools/image-converter/core/capabilities', () => ({
  detectAvifSupport: vi.fn(async () => false),
}))
vi.mock('./components/target-cursor/TargetCursor', () => ({
  default: () => null,
}))
vi.mock('./components/depth-carousel/DepthCarousel', () => ({
  default: ({ items }: any) => <div data-testid="carousel">{items?.length || 0}</div>,
}))
vi.mock('./components/elastic-slider/ElasticSlider', () => ({
  default: ({ value }: { value: number }) => <span data-testid="elastic-slider">{value}</span>,
}))

function stubMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: prefersDark,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

function renderAt(initialPath: string) {
  stubMatchMedia(false)
  const router = createMemoryRouter(routes, { initialEntries: [initialPath] })
  render(
    <ThemeProvider>
      <PlanProvider>
        <RouterProvider router={router} />
      </PlanProvider>
    </ThemeProvider>,
  )
  return router
}

describe('app router', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('renders the registry-driven home grid at the index route', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: 'Tools' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Image Converter' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Icon Generator' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Image Resizer' })).toBeInTheDocument()
  })

  it('renders the icon generator tool page at the canonical route', async () => {
    renderAt('/tools/icon-generator')
    expect(await screen.findByRole('heading', { level: 1, name: 'Icon Generator' })).toBeInTheDocument()
    expect(await screen.findByText(/No files added/)).toBeInTheDocument()
    expect(screen.getByText(/EXIF\/ICC metadata will be lost/)).toBeInTheDocument()
  })

  it('redirects the legacy /icon-generator alias to the canonical route', async () => {
    const router = renderAt('/icon-generator')
    expect(await screen.findByRole('heading', { level: 1, name: 'Icon Generator' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tools/icon-generator')
  })

  it('renders the image resizer tool page at the canonical route', async () => {
    renderAt('/tools/image-resizer')
    expect(await screen.findByRole('heading', { level: 1, name: 'Image Resizer' })).toBeInTheDocument()
    expect(await screen.findByText(/Drag images here or click to browse/)).toBeInTheDocument()
    expect(screen.getByText(/EXIF\/ICC metadata will be lost/)).toBeInTheDocument()
  })

  it('redirects the legacy /image-resizer alias to the canonical route', async () => {
    const router = renderAt('/image-resizer')
    expect(await screen.findByRole('heading', { level: 1, name: 'Image Resizer' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tools/image-resizer')
  })

  it('renders a tool page at the canonical registry route with lazy content', async () => {
    renderAt('/tools/image-converter')
    expect(await screen.findByRole('heading', { level: 1, name: 'Image Converter' })).toBeInTheDocument()
    expect(await screen.findByText(/Drag images here or click to browse/)).toBeInTheDocument()
    expect(screen.getByText(/EXIF\/ICC metadata will be lost/)).toBeInTheDocument()
  })

  it('redirects the legacy /image-converter alias to the canonical route', async () => {
    const router = renderAt('/image-converter')
    expect(await screen.findByRole('heading', { level: 1, name: 'Image Converter' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/tools/image-converter')
  })

  it('sends unknown tool ids back to the home page', async () => {
    const router = renderAt('/tools/does-not-exist')
    expect(await screen.findByRole('heading', { name: 'Tools' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('renders the upgrade placeholder for ProRoute redirects', () => {
    renderAt('/upgrade')
    expect(screen.getByRole('heading', { name: 'Upgrade to Pro' })).toBeInTheDocument()
  })
})
