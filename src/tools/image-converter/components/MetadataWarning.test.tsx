import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MetadataWarning } from './MetadataWarning'

describe('MetadataWarning', () => {
  it('renders on mount with the EXIF/ICC loss warning, without any interaction', () => {
    render(<MetadataWarning />)
    const warning = screen.getByRole('note')
    expect(warning).toHaveTextContent('EXIF/ICC metadata will be lost')
    expect(warning).toHaveTextContent('Canvas conversion strips EXIF/ICC')
  })
})
