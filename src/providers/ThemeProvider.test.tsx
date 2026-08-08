import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { THEME_STORAGE_KEY, ThemeProvider, useTheme } from './ThemeProvider'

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

function Probe() {
  const { theme, toggle } = useTheme()
  return (
    <button type="button" onClick={toggle}>
      Theme: {theme}
    </button>
  )
}

function renderProbe(systemDark: boolean) {
  stubMatchMedia(systemDark)
  return render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  )
}

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
  })

  it('sets data-theme on the root and persists toggles to localStorage', async () => {
    const user = userEvent.setup()
    renderProbe(false)
    expect(document.documentElement.dataset.theme).toBe('kanagawa')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('kanagawa')

    await user.click(screen.getByRole('button', { name: 'Theme: kanagawa' }))
    expect(document.documentElement.dataset.theme).toBe('dragon')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dragon')

    await user.click(screen.getByRole('button', { name: 'Theme: dragon' }))
    expect(document.documentElement.dataset.theme).toBe('kanagawa')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('kanagawa')
  })

  it('restores a stored theme on load (persists across reload)', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dragon')
    renderProbe(false)
    expect(document.documentElement.dataset.theme).toBe('dragon')
  })

  it('defaults to dragon when the system prefers dark', () => {
    renderProbe(true)
    expect(document.documentElement.dataset.theme).toBe('dragon')
  })

  it('defaults to kanagawa when the system prefers light', () => {
    renderProbe(false)
    expect(document.documentElement.dataset.theme).toBe('kanagawa')
  })

  it('falls back to the system preference when the stored value is invalid', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'neon')
    renderProbe(true)
    expect(document.documentElement.dataset.theme).toBe('dragon')
  })

  it('throws when used outside the provider', () => {
    stubMatchMedia(false)
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/)
  })
})
