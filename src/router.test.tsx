import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { routes } from './router'
import { ThemeProvider } from './providers/ThemeProvider'
import { PlanProvider } from './providers/PlanProvider'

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
  })

  it('renders a tool page at the canonical registry route with lazy content', async () => {
    renderAt('/tools/image-converter')
    expect(await screen.findByRole('heading', { level: 1, name: 'Image Converter' })).toBeInTheDocument()
    expect(await screen.findByText(/Coming soon/)).toBeInTheDocument()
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
