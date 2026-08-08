import { describe, expect, it, vi } from 'vitest'
import { getTool, tools } from './registry'

// heic2any references `Worker` at import time, which jsdom lacks; the lazy
// module pulls it in transitively via the converter pipeline.
vi.mock('./tools/image-converter/core/heic', () => ({
  convertHeic: vi.fn(async () => new Blob(['heic-png'], { type: 'image/png' })),
}))

describe('tool registry', () => {
  it('registers image-converter with plan free and canonical route', () => {
    const entry = getTool('image-converter')
    expect(entry?.name).toBe('Image Converter')
    expect(entry?.slug).toBe('image-converter')
    expect(entry?.plan).toBe('free')
    expect(entry?.route).toBe('/tools/image-converter')
    expect(entry?.description.length).toBeGreaterThan(0)
    expect(typeof entry?.metadataWarning).toBe('function')
  })

  it('has one tool with the expected id', () => {
    expect(tools).toHaveLength(1)
    expect(tools[0]!.id).toBe('image-converter')
  })

  it('resolves the lazy component to a renderable component', async () => {
    const entry = getTool('image-converter')!
    const mod = await entry.lazyComponent()
    expect(typeof mod.default).toBe('function')
  })

  it('returns undefined for an unknown tool id', () => {
    expect(getTool('does-not-exist')).toBeUndefined()
  })

  it('keeps every entry valid for the surfaces that render from it', () => {
    const ids = tools.map((tool) => tool.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const tool of tools) {
      expect(tool.route.startsWith('/tools/')).toBe(true)
      expect(tool.plan).toBe('free')
      expect(typeof tool.icon).toBe('function')
      expect(typeof tool.lazyComponent).toBe('function')
    }
  })
})
