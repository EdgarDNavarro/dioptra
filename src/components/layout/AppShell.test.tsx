import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { AppShell } from './AppShell'
import { ThemeProvider } from '../../providers/ThemeProvider'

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

const localRoutes = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <h2>Home content</h2> },
      { path: 'tools/:toolId', element: <h2>Tool route</h2> },
    ],
  },
]

function renderShell(children?: React.ReactNode, initialPath = '/') {
  stubMatchMedia(true)
  if (children) {
    return render(
      <ThemeProvider>
        <MemoryRouter>
          <AppShell>{children}</AppShell>
        </MemoryRouter>
      </ThemeProvider>,
    )
  }
  const router = createMemoryRouter(localRoutes, { initialEntries: [initialPath] })
  return render(
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>,
  )
}

describe('AppShell', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('renders the brand in the header', () => {
    renderShell()
    expect(screen.getAllByText('Dioptra').length).toBeGreaterThanOrEqual(1)
  })

  it('renders a tool link in the navigation', () => {
    renderShell()
    const link = screen.getByRole('link', { name: 'Tools' })
    expect(link).toHaveAttribute('href', '/tools/image-converter')
  })

  it('renders explicit children in the main area', () => {
    renderShell(<h2>My tool</h2>)
    expect(screen.getByRole('heading', { name: 'My tool' })).toBeInTheDocument()
  })

  it('renders the routed page in the main area via Outlet', () => {
    renderShell()
    expect(screen.getByRole('heading', { name: 'Home content' })).toBeInTheDocument()
  })

  it('highlights the active nav link', async () => {
    renderShell(undefined, '/tools/image-converter')
    expect(screen.getByRole('heading', { name: 'Tool route' })).toBeInTheDocument()
    const link = screen.getByRole('link', { name: 'Tools' })
    expect(link).toHaveAttribute('aria-current', 'page')
  })

  it('renders a theme toggle button with an icon', () => {
    localStorage.setItem('dioptra.theme', 'dark')
    renderShell()
    const button = screen.getByRole('button', { name: /switch to light mode/i })
    expect(button).toBeInTheDocument()
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('renders the footer', () => {
    renderShell()
    expect(screen.getByText(/Client-side transformations/)).toBeInTheDocument()
  })
})
