import { describe, expect, it, vi } from 'vitest'
import { getTool, tools } from './registry'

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
    expect(entry?.description).toContain('Transform')
    expect(typeof entry?.metadataWarning).toBe('function')
  })

  it('has three tools with the expected ids', () => {
    expect(tools).toHaveLength(3)
    expect(tools[0]!.id).toBe('image-converter')
    expect(tools[1]!.id).toBe('icon-generator')
    expect(tools[2]!.id).toBe('image-resizer')
  })

  it('registers icon-generator with plan free and canonical route', () => {
    const entry = getTool('icon-generator')
    expect(entry?.name).toBe('Icon Generator')
    expect(entry?.slug).toBe('icon-generator')
    expect(entry?.plan).toBe('free')
    expect(entry?.route).toBe('/tools/icon-generator')
    expect(entry?.description).toContain('16x16')
    expect(typeof entry?.metadataWarning).toBe('function')
  })

  it('registers image-resizer with plan free and canonical route', () => {
    const entry = getTool('image-resizer')
    expect(entry?.name).toBe('Image Resizer')
    expect(entry?.slug).toBe('image-resizer')
    expect(entry?.plan).toBe('free')
    expect(entry?.route).toBe('/tools/image-resizer')
    expect(entry?.description).toContain('Rescale')
    expect(typeof entry?.metadataWarning).toBe('function')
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
      expect(typeof tool.icon).toBe('object')
      expect(typeof tool.lazyComponent).toBe('function')
    }
  })
})
