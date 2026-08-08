import { describe, expect, it } from 'vitest'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import {
  canAccessPlan,
  PlanProvider,
  ProBadge,
  ProFeature,
  ProRoute,
  type Plan,
} from './PlanProvider'

describe('canAccessPlan', () => {
  it('lets the free plan access free features only', () => {
    expect(canAccessPlan('free', 'free')).toBe(true)
    expect(canAccessPlan('free', 'pro')).toBe(false)
  })

  it('lets the pro plan access every feature', () => {
    expect(canAccessPlan('pro', 'pro')).toBe(true)
    expect(canAccessPlan('pro', 'free')).toBe(true)
  })
})

describe('ProFeature', () => {
  it('hides children and shows the upgrade prompt on the free plan', () => {
    render(
      <PlanProvider>
        <ProFeature>
          <p>Secret pro content</p>
        </ProFeature>
      </PlanProvider>,
    )
    expect(screen.queryByText('Secret pro content')).not.toBeInTheDocument()
    expect(screen.getByText('Pro')).toBeInTheDocument()
    expect(screen.getByText(/Upgrade to Pro/)).toBeInTheDocument()
  })

  it('renders children on the pro plan without the badge', () => {
    render(
      <PlanProvider initialPlan="pro">
        <ProFeature>
          <p>Secret pro content</p>
        </ProFeature>
      </PlanProvider>,
    )
    expect(screen.getByText('Secret pro content')).toBeInTheDocument()
    expect(screen.queryByText('Pro')).not.toBeInTheDocument()
  })
})

describe('ProRoute', () => {
  function renderRoute(plan: Plan) {
    const router = createMemoryRouter(
      [
        {
          path: '/',
          element: (
            <ProRoute>
              <h1>Pro only area</h1>
            </ProRoute>
          ),
        },
        { path: '/upgrade', element: <h1>Upgrade to Pro</h1> },
      ],
      { initialEntries: ['/'] },
    )
    render(
      <PlanProvider initialPlan={plan}>
        <RouterProvider router={router} />
      </PlanProvider>,
    )
    return router
  }

  it('redirects free users to the upgrade placeholder', () => {
    const router = renderRoute('free')
    expect(router.state.location.pathname).toBe('/upgrade')
    expect(screen.getByRole('heading', { name: 'Upgrade to Pro' })).toBeInTheDocument()
  })

  it('renders the gated area for pro users', () => {
    renderRoute('pro')
    expect(screen.getByRole('heading', { name: 'Pro only area' })).toBeInTheDocument()
  })
})

describe('ProBadge', () => {
  it('renders a visible Pro indicator', () => {
    render(<ProBadge />)
    expect(screen.getByText('Pro')).toBeInTheDocument()
  })
})
