import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PlanProvider, usePlan } from './PlanProvider'

function Probe() {
  const { plan } = usePlan()
  return <span>Current plan: {plan}</span>
}

describe('PlanProvider', () => {
  it('defaults to the free plan on boot', () => {
    render(
      <PlanProvider>
        <Probe />
      </PlanProvider>,
    )
    expect(screen.getByText('Current plan: free')).toBeInTheDocument()
  })

  it('throws when used outside the provider', () => {
    expect(() => render(<Probe />)).toThrow(/PlanProvider/)
  })
})
