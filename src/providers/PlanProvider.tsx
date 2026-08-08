import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'

export type Plan = 'free' | 'pro'

export function canAccessPlan(current: Plan, required: Plan): boolean {
  if (required === 'free') return true
  return current === 'pro'
}

interface PlanContextValue {
  plan: Plan
  canAccess: (required: Plan) => boolean
}

const PlanContext = createContext<PlanContextValue | null>(null)

interface PlanProviderProps {
  children: ReactNode
  /** Test seam + future Pro tier; production always renders with the default. */
  initialPlan?: Plan
}

export function PlanProvider({ children, initialPlan = 'free' }: PlanProviderProps) {
  const value = useMemo(
    () => ({
      plan: initialPlan,
      canAccess: (required: Plan) => canAccessPlan(initialPlan, required),
    }),
    [initialPlan],
  )
  return <PlanContext.Provider value={value}>{children}</PlanContext.Provider>
}

export function usePlan(): PlanContextValue {
  const context = useContext(PlanContext)
  if (!context) throw new Error('usePlan must be used within a PlanProvider')
  return context
}

interface GateProps {
  required?: Plan
  children: ReactNode
}

export function ProFeature({ required = 'pro', children }: GateProps) {
  const { canAccess } = usePlan()
  if (canAccess(required)) return <>{children}</>
  return (
    <div className="pro-gate">
      <ProBadge />
      <span>Upgrade to Pro to unlock this feature.</span>
    </div>
  )
}

export function ProRoute({ required = 'pro', children }: GateProps) {
  const { canAccess } = usePlan()
  if (!canAccess(required)) return <Navigate to="/upgrade" replace />
  return <>{children}</>
}

export function ProBadge() {
  return <Badge tone="pro">Pro</Badge>
}
