import { createContext, useContext, useMemo, type ReactNode } from 'react'

export type Plan = 'free' | 'pro'

interface PlanContextValue {
  plan: Plan
}

const PlanContext = createContext<PlanContextValue | null>(null)

export function PlanProvider({ children }: { children: ReactNode }) {
  // v1 ships with the free plan only; a future Pro tier can upgrade this value.
  const value = useMemo(() => ({ plan: 'free' as const }), [])
  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>
}

export function usePlan(): PlanContextValue {
  const context = useContext(PlanContext)
  if (!context) throw new Error('usePlan must be used within a PlanProvider')
  return context
}
