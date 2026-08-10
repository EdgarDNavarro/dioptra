import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HomePage, ToolCard } from './HomePage'
import { getComingSoonTools, type Tool } from '../registry'

vi.mock('../components/balatro/Balatro', () => ({
  default: () => <div data-testid="balatro-mock" />,
}))
vi.mock('../components/molten-metal/MoltenMetal', () => ({
  default: () => <div data-testid="molten-mock" />,
}))
vi.mock('../components/topography/Topography', () => ({
  default: () => <div data-testid="topography-mock" />,
}))
vi.mock('../components/stroke-text/StrokeText', () => ({
  default: ({ text }: { text?: string }) => <span>{text}</span>,
}))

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
  it('renders the hero headline', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: /transform anything/i })).toBeInTheDocument()
    expect(screen.getByText(/nothing leaves your device/i)).toBeInTheDocument()
  })

  it('renders the hero CTA that links to tools section', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /explore tools/i })).toHaveAttribute('href', '#tools')
  })

  it('renders one card per registry entry with name, description, icon, and route', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    const cardLink = screen.getByRole('link', { name: /Image Converter/ })
    expect(cardLink).toHaveAttribute('href', '/tools/image-converter')
    expect(cardLink.querySelector('svg')).not.toBeNull()
    expect(screen.getByText(/Transform PNG, JPEG, WebP/)).toBeInTheDocument()
  })

  it('renders the how-it-works section with step numbers', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'How it works' })).toBeInTheDocument()
    expect(screen.getByText('01')).toBeInTheDocument()
    expect(screen.getByText('02')).toBeInTheDocument()
    expect(screen.getByText('03')).toBeInTheDocument()
    expect(screen.getByText('Drop or pick a file')).toBeInTheDocument()
    expect(screen.getByText('Choose your output')).toBeInTheDocument()
    expect(screen.getByText('Download and go')).toBeInTheDocument()
  })

  it('renders the coming soon section with locked cards', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Coming soon' })).toBeInTheDocument()
    const comingSoon = getComingSoonTools()
    for (const tool of comingSoon) {
      expect(screen.getByText(tool.name)).toBeInTheDocument()
    }
  })

  it('renders a Pro badge only for gated tools in an injected list', () => {
    render(
      <MemoryRouter>
        <ToolCard tool={freeTool} />
      </MemoryRouter>,
    )
    expect(screen.queryByText('Pro')).not.toBeInTheDocument()

    render(
      <MemoryRouter>
        <ToolCard tool={proTool} />
      </MemoryRouter>,
    )
    expect(screen.getByText('Pro')).toBeInTheDocument()
  })

  it('renders all landing page sections', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { name: 'Tools' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'How it works' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Coming soon' })).toBeInTheDocument()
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
