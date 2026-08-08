import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomePage, ToolCard } from './HomePage'
import { tools, type Tool } from '../registry'

function Icon() {
  return (
    <svg aria-hidden="true" width={20} height={20} viewBox="0 0 20 20">
      <circle cx="10" cy="10" r="8" fill="currentColor" />
    </svg>
  )
}

const freeTool: Tool = {
  id: 'alpha',
  slug: 'alpha',
  name: 'Alpha',
  description: 'Free helper tool.',
  icon: Icon,
  plan: 'free',
  route: '/tools/alpha',
  lazyComponent: async () => ({ default: () => null }),
}

const proTool: Tool = {
  id: 'omega',
  slug: 'omega',
  name: 'Omega',
  description: 'Advanced pro tool.',
  icon: Icon,
  plan: 'pro',
  route: '/tools/omega',
  lazyComponent: async () => ({ default: () => null }),
}

describe('HomePage', () => {
  it('renders one card per registry entry with name, description, icon, and route', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    const cardHeadings = screen.getAllByRole('heading', { level: 2 })
    expect(cardHeadings).toHaveLength(tools.length)
    const cardLink = screen.getByRole('link', { name: /Image Converter/ })
    expect(cardLink).toHaveAttribute('href', '/tools/image-converter')
    expect(cardLink.querySelector('svg')).not.toBeNull()
    expect(screen.getByText(/Convert PNG, JPEG, WebP, and AVIF/)).toBeInTheDocument()
  })

  it('renders a card per tool in the injected list, with a Pro badge only on gated tools', () => {
    render(
      <MemoryRouter>
        <HomePage toolList={[freeTool, proTool]} />
      </MemoryRouter>,
    )
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(2)
    expect(screen.getByText('Alpha')).toBeInTheDocument()
    expect(screen.getByText('Omega')).toBeInTheDocument()
    expect(screen.getAllByText('Pro')).toHaveLength(1)
  })
})

describe('ToolCard', () => {
  it('shows no Pro badge for a free tool', () => {
    render(
      <MemoryRouter>
        <ToolCard tool={freeTool} />
      </MemoryRouter>,
    )
    expect(screen.queryByText('Pro')).not.toBeInTheDocument()
  })

  it('links to the tool route', () => {
    render(
      <MemoryRouter>
        <ToolCard tool={proTool} />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /Omega/ })).toHaveAttribute('href', '/tools/omega')
  })
})
