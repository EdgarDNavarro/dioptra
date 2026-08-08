import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'

// Resolves against vitest's cwd, which is the project root.
const css = readFileSync('src/styles/themes.css', 'utf8')

function themeBlock(theme: string): string {
  return css.match(new RegExp(`\\[data-theme='${theme}'\\][\\s\\S]*?}`))?.[0] ?? ''
}

describe('theme tokens', () => {
  it('defines the Dragon dark palette under [data-theme="dragon"]', () => {
    const dragon = themeBlock('dragon')
    expect(dragon).toContain('--color-bg: #1a1a2e')
    expect(dragon).toContain('--color-bg-alt: #22223a')
    expect(dragon).toContain('--color-fg: #c0c0c0')
    expect(dragon).toContain('--color-fg-dim: #6e6e8a')
    expect(dragon).toContain('--color-accent: #7e9cd8')
    expect(dragon).toContain('--color-gold: #c0a36e')
    expect(dragon).toContain('--color-purple: #957fb8')
    expect(dragon).toContain('--color-danger: #d27e99')
    expect(dragon).toContain('--color-success: #9ccf8d')
    expect(dragon).toContain('--color-cyan: #7aa89f')
    expect(dragon).toContain('--color-orange: #d4a25c')
    expect(dragon).toContain('--color-yellow: #e6c384')
    expect(dragon).toContain('color-scheme: dark')
  })

  it('defines the Kanagawa light palette under [data-theme="kanagawa"]', () => {
    const light = themeBlock('kanagawa')
    expect(light).toContain('--color-bg: #f2ecbc')
    expect(light).toContain('--color-bg-alt: #e8e1b0')
    expect(light).toContain('--color-fg: #545464')
    expect(light).toContain('--color-fg-dim: #9090a0')
    expect(light).toContain('--color-accent: #5f83c4')
    expect(light).toContain('color-scheme: light')
  })

  it('defines shared scale variables on :root', () => {
    expect(css).toContain('--fs-sm:')
    expect(css).toContain('--fs-base:')
    expect(css).toContain('--fs-lg:')
    expect(css).toContain('--fs-xl:')
    expect(css).toMatch(/--sp-[1-8]:/g)
    expect(css).toContain('--r-sm:')
    expect(css).toContain('--r-md:')
    expect(css).toContain('--r-lg:')
    expect(css).toContain('--shadow-1:')
    expect(css).toContain('--shadow-2:')
  })
})
