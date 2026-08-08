import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AppShell } from './AppShell'
import { THEME_STORAGE_KEY, ThemeProvider } from '../../providers/ThemeProvider'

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

// Local fixture keeps this suite independent of the app router.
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
  stubMatchMedia(false)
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

  it('renders the brand and a registry-driven tool link in the sidebar', () => {
    renderShell()
    expect(screen.getByText('Dioptra')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /Image Converter/ })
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

  it('highlights the sidebar link of the active route', async () => {
    renderShell(undefined, '/tools/image-converter')
    expect(screen.getByRole('heading', { name: 'Tool route' })).toBeInTheDocument()
    const link = await screen.findByRole('link', { name: /Image Converter/ })
    expect(link).toHaveAttribute('aria-current', 'page')
  })

  it('toggles the theme from the sidebar and persists it', async () => {
    const user = userEvent.setup()
    renderShell()
    expect(document.documentElement.dataset.theme).toBe('kanagawa')

    await user.click(screen.getByRole('button', { name: 'Theme: kanagawa' }))
    expect(document.documentElement.dataset.theme).toBe('dragon')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dragon')
  })
})
