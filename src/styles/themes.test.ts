import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const cssPath = path.resolve(__dirname, '../styles/themes.css')
const css = fs.readFileSync(cssPath, 'utf-8')

describe('theme tokens', () => {
  it('imports Inter from Google Fonts', () => {
    expect(css).toContain("url('https://fonts.googleapis.com/css2?family=Inter")
  })

  it('defines dark body palette on :root', () => {
    expect(css).toContain('--bg-body: #120f17')
    expect(css).toContain('--bg-card: #1b1722')
    expect(css).toContain('--bg-elevated: #211c2a')
    expect(css).toContain('--bg-hover: #373044')
  })

  it('defines border colors', () => {
    expect(css).toContain('--border-primary: #2f293a')
    expect(css).toContain('--border-subtle: #2f293a')
  })

  it('defines accent colors with purple primary', () => {
    expect(css).toContain('--color-primary: #a855f7')
    expect(css).toContain('--color-accent: #b497cf')
  })

  it('defines text colors', () => {
    expect(css).toContain('--text-primary: #fff')
    expect(css).toContain('--text-dimmed: #a1a1aa')
  })

  it('defines font families', () => {
    expect(css).toContain("--font-sans: 'Inter'")
    expect(css).toContain("--font-mono:")
  })

  it('defines shared scale variables on :root', () => {
    expect(css).toContain('--fs-xs:')
    expect(css).toContain('--sp-1:')
    expect(css).toContain('--radius-sm:')
    expect(css).toContain('--shadow-sm:')
  })

  it('defines transitions', () => {
    expect(css).toContain('--transition-fast:')
    expect(css).toContain('--transition-base:')
  })

  it('includes backward-compat color aliases for existing components', () => {
    expect(css).toContain('--color-bg: var(--bg-body)')
    expect(css).toContain('--color-surface: var(--bg-elevated)')
    expect(css).toContain('--color-fg: var(--text-primary)')
    expect(css).toContain('--color-border: var(--border-subtle)')
    expect(css).toContain('--color-accent-dim: var(--color-accent-muted)')
    expect(css).toContain('--color-success:')
    expect(css).toContain('--color-danger:')
    expect(css).toContain('--color-gold:')
  })
})
