import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { THEME_STORAGE_KEY, ThemeProvider, useTheme } from './ThemeProvider'

function stubMatchMedia(prefersDark: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: !prefersDark,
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
  const { theme } = useTheme()
  return <span data-testid="theme-value">Theme: {theme}</span>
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

  it('defaults to dark when no preference is stored and system prefers dark', () => {
    renderProbe(true)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('defaults to light when system prefers light and nothing is stored', () => {
    renderProbe(false)
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('respects the stored dark theme', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    renderProbe(false)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('respects the stored light theme', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light')
    renderProbe(true)
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('falls back to system dark when stored value is invalid and system is dark', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'neon')
    renderProbe(true)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })

  it('falls back to system light when stored value is invalid and system is light', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'neon')
    renderProbe(false)
    expect(document.documentElement.dataset.theme).toBe('light')
  })

  it('provides the current theme to consumers', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    renderProbe(false)
    expect(screen.getByTestId('theme-value')).toHaveTextContent('Theme: dark')
  })

  it('throws when used outside the provider', () => {
    stubMatchMedia(false)
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/)
  })
})
