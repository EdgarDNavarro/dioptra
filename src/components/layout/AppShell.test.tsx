import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import { AppShell } from './AppShell'

vi.mock('../tools-menu/ToolsMenu', () => ({ ToolsMenu: () => null }))
vi.mock('../target-cursor/TargetCursor', () => ({ default: () => null }))

function stubMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: prefersDark, media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    })),
  })
}

const localRoutes = [{ path: '/', element: <AppShell />, children: [
  { index: true, element: <h2>Home content</h2> },
  { path: 'tools/:toolId', element: <h2>Tool route</h2> },
]}]

function renderShell(children?: React.ReactNode, initialPath = '/') {
  stubMatchMedia(true)
  if (children) return render(<MemoryRouter><AppShell>{children}</AppShell></MemoryRouter>)
  const router = createMemoryRouter(localRoutes, { initialEntries: [initialPath] })
  return render(<RouterProvider router={router} />)
}

describe('AppShell', () => {
  beforeEach(() => { localStorage.clear(); delete document.documentElement.dataset.theme })
  it('renders the brand', () => { renderShell(); expect(screen.getAllByText('Dioptra').length).toBeGreaterThanOrEqual(1) })
  it('renders home link', () => { renderShell(); expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/') })
  it('renders children', () => { renderShell(<h2>My tool</h2>); expect(screen.getByRole('heading', { name: 'My tool' })).toBeInTheDocument() })
  it('renders outlet', () => { renderShell(); expect(screen.getByRole('heading', { name: 'Home content' })).toBeInTheDocument() })
  it('renders tool route', () => { renderShell(undefined, '/tools/image-converter'); expect(screen.getByRole('heading', { name: 'Tool route' })).toBeInTheDocument() })
  it('renders footer', () => { renderShell(); expect(screen.getByText(/Client-side transformations/)).toBeInTheDocument() })
})
