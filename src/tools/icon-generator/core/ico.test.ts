import { describe, expect, it } from 'vitest'
import { buildIco } from './ico'

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]

/** Minimal fake PNG: 8-byte signature + a 4-byte BE marker so payloads are distinguishable. */
function fakePng(size: number): Uint8Array {
  const bytes = new Uint8Array(12)
  bytes.set(PNG_SIGNATURE)
  new DataView(bytes.buffer).setUint32(8, size, false)
  return bytes
}

function pngAt(ico: Uint8Array, offset: number): Uint8Array {
  return ico.slice(offset, offset + PNG_SIGNATURE.length)
}

/** DataView over the ICONDIRENTRY at the given index. */
function entry(ico: Uint8Array, index: number): DataView {
  return new DataView(ico.buffer, 6 + 16 * index, 16)
}

describe('buildIco — ICONDIR header', () => {
  it('writes the 00 00 01 00 magic, reserved and type', () => {
    const ico = buildIco([{ width: 16, height: 16, png: fakePng(16) }])
    expect(Array.from(ico.slice(0, 4))).toEqual([0x00, 0x00, 0x01, 0x00])
  })

  it('writes the entry count as a little-endian u16', () => {
    const one = buildIco([{ width: 16, height: 16, png: fakePng(16) }])
    expect(new DataView(one.buffer).getUint16(4, true)).toBe(1)
    expect(Array.from(one.slice(4, 6))).toEqual([0x01, 0x00])

    const three = buildIco([
      { width: 16, height: 16, png: fakePng(16) },
      { width: 32, height: 32, png: fakePng(32) },
      { width: 48, height: 48, png: fakePng(48) },
    ])
    expect(new DataView(three.buffer).getUint16(4, true)).toBe(3)
    expect(Array.from(three.slice(4, 6))).toEqual([0x03, 0x00])
  })

  it('produces a valid header with count 0 for an empty entries array', () => {
    const ico = buildIco([])
    expect(ico).toHaveLength(6)
    expect(Array.from(ico.slice(0, 4))).toEqual([0x00, 0x00, 0x01, 0x00])
    expect(new DataView(ico.buffer).getUint16(4, true)).toBe(0)
  })
})

describe('buildIco — single entry', () => {
  it('places the payload after the 6-byte header and 16-byte entry', () => {
    const png = fakePng(16)
    const ico = buildIco([{ width: 16, height: 16, png }])
    expect(ico).toHaveLength(6 + 16 + png.length)
    expect(entry(ico, 0).getUint32(12, true)).toBe(22)
    expect(Array.from(pngAt(ico, 22))).toEqual(PNG_SIGNATURE)
  })

  it('encodes width, height, planes, bpp and resource size fields', () => {
    const ico = buildIco([{ width: 48, height: 48, png: fakePng(48) }])
    const e = entry(ico, 0)
    expect(e.getUint8(0)).toBe(48) // width
    expect(e.getUint8(1)).toBe(48) // height
    expect(e.getUint8(2)).toBe(0) // color count
    expect(e.getUint8(3)).toBe(0) // reserved
    expect(e.getUint16(4, true)).toBe(1) // planes
    expect(e.getUint16(6, true)).toBe(32) // bpp
    expect(e.getUint32(8, true)).toBe(12) // bytes in resource
  })
})

describe('buildIco — three entries (16, 32, 48)', () => {
  const entries = [
    { width: 16, height: 16, png: fakePng(16) },
    { width: 32, height: 32, png: fakePng(32) },
    { width: 48, height: 48, png: fakePng(48) },
  ]
  const ico = buildIco(entries)

  it('reports count 3 and the expected total size', () => {
    expect(ico).toHaveLength(6 + 16 * 3 + 12 * 3)
  })

  it('starts payloads at offset 54 (6 + 16 x 3) with valid PNG signatures', () => {
    const offsets = [54, 66, 78]
    offsets.forEach((offset, index) => {
      expect(entry(ico, index).getUint32(12, true)).toBe(offset)
      expect(Array.from(pngAt(ico, offset))).toEqual(PNG_SIGNATURE)
      expect(new DataView(ico.buffer).getUint32(offset + 8, false)).toBe(entries[index].width)
    })
  })

  it('writes offsets as little-endian u32', () => {
    // entry 0 offset field starts at byte 6 + 12 = 18; 54 decimal = 0x36
    expect(Array.from(ico.slice(18, 22))).toEqual([0x36, 0x00, 0x00, 0x00])
  })

  it('keeps offsets sequential: next = current + resource size', () => {
    for (let i = 0; i < entries.length - 1; i++) {
      const size = entry(ico, i).getUint32(8, true)
      const offset = entry(ico, i).getUint32(12, true)
      expect(entry(ico, i + 1).getUint32(12, true)).toBe(offset + size)
    }
  })

  it('ends exactly at the last payload boundary', () => {
    const last = entries.length - 1
    const lastEnd = entry(ico, last).getUint32(12, true) + entry(ico, last).getUint32(8, true)
    expect(lastEnd).toBe(ico.length)
  })
})

describe('buildIco — 256px dimension encoding', () => {
  it('encodes a 256 x 256 entry as width 0 and height 0', () => {
    const ico = buildIco([{ width: 256, height: 256, png: fakePng(256) }])
    expect(entry(ico, 0).getUint8(0)).toBe(0)
    expect(entry(ico, 0).getUint8(1)).toBe(0)
  })

  it('encodes sizes below 256 directly', () => {
    const ico = buildIco([{ width: 32, height: 48, png: fakePng(32) }])
    expect(entry(ico, 0).getUint8(0)).toBe(32)
    expect(entry(ico, 0).getUint8(1)).toBe(48)
  })
})
