import { describe, expect, it, vi } from 'vitest'
import heic2any from 'heic2any'
import { convertHeic } from './heic'

vi.mock('heic2any', () => ({ default: vi.fn() }))

const heic2anyMock = vi.mocked(heic2any)

function heicFile(): File {
  return new File([new Uint8Array(8)], 'shot.heic', { type: 'image/heic' })
}

describe('convertHeic', () => {
  it('returns the PNG blob heic2any produces for a single-image HEIC', async () => {
    const png = new Blob(['png-bytes'], { type: 'image/png' })
    heic2anyMock.mockResolvedValueOnce(png)

    const result = await convertHeic(heicFile())

    expect(result).toBe(png)
    expect(heic2anyMock).toHaveBeenCalledWith(
      expect.objectContaining({ toType: 'image/png', blob: expect.any(File) }),
    )
  })

  it('takes the first image when heic2any returns multiple', async () => {
    const first = new Blob(['first'], { type: 'image/png' })
    const second = new Blob(['second'], { type: 'image/png' })
    heic2anyMock.mockResolvedValueOnce([first, second])

    const result = await convertHeic(heicFile())

    expect(result).toBe(first)
  })

  it('propagates a heic2any failure so the pipeline surfaces it as an error', async () => {
    heic2anyMock.mockRejectedValueOnce(new Error('heic decode failed'))

    await expect(convertHeic(heicFile())).rejects.toThrow('heic decode failed')
  })
})
