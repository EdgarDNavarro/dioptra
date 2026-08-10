/**
 * Dependency-free ICO builder (PNG-embedded entries only).
 *
 * Layout: ICONDIR (6 bytes) + ICONDIRENTRY x N (16 bytes each) + PNG payloads.
 * All multi-byte fields are little-endian. Per the ICO spec, a dimension byte
 * of 0 encodes 256.
 */

const ICONDIR_SIZE = 6
const ICONDIRENTRY_SIZE = 16

export interface IcoEntry {
  width: number
  height: number
  /** PNG-encoded image payload. */
  png: Uint8Array
}

/** 0 encodes 256 in ICO entries; 1..255 encode directly. */
function encodeDimension(size: number): number {
  return size === 256 ? 0 : size
}

/**
 * Assemble a valid `.ico` from PNG payloads. An empty entries array yields a
 * spec-valid 6-byte header with count 0 (callers in practice pass 16/32/48).
 */
export function buildIco(entries: IcoEntry[]): Uint8Array {
  const payloadBytes = entries.reduce((sum, entry) => sum + entry.png.length, 0)
  const total = ICONDIR_SIZE + ICONDIRENTRY_SIZE * entries.length + payloadBytes
  const buffer = new ArrayBuffer(total)
  const view = new DataView(buffer)
  const out = new Uint8Array(buffer)

  // ICONDIR: reserved(0), type(1 = icon), count
  view.setUint16(0, 0, true)
  view.setUint16(2, 1, true)
  view.setUint16(4, entries.length, true)

  let offset = ICONDIR_SIZE + ICONDIRENTRY_SIZE * entries.length
  let cursor = ICONDIR_SIZE
  for (const entry of entries) {
    view.setUint8(cursor, encodeDimension(entry.width))
    view.setUint8(cursor + 1, encodeDimension(entry.height))
    view.setUint8(cursor + 2, 0) // color count (unused for PNG entries)
    view.setUint8(cursor + 3, 0) // reserved
    view.setUint16(cursor + 4, 1, true) // planes
    view.setUint16(cursor + 6, 32, true) // bits per pixel
    view.setUint32(cursor + 8, entry.png.length, true) // bytes in resource
    view.setUint32(cursor + 12, offset, true) // image offset
    out.set(entry.png, offset)
    offset += entry.png.length
    cursor += ICONDIRENTRY_SIZE
  }

  return out
}
