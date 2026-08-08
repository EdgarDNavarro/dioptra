import { beforeEach, describe, expect, it, vi } from 'vitest'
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

function renderShell(children?: React.ReactNode) {
  stubMatchMedia(false)
  return render(
    <ThemeProvider>
      <AppShell>{children}</AppShell>
    </ThemeProvider>,
  )
}

describe('AppShell', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('renders the brand and a placeholder in the main area', () => {
    renderShell()
    expect(screen.getByText('Dioptra')).toBeInTheDocument()
    expect(screen.getByText('Pick a tool to get started')).toBeInTheDocument()
  })

  it('renders children in the main area', () => {
    renderShell(<h2>My tool</h2>)
    expect(screen.getByRole('heading', { name: 'My tool' })).toBeInTheDocument()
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
