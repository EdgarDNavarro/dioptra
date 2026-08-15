import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react'
import { createBrowserRouter, Navigate, useParams, type RouteObject } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { ToolShell } from './components/layout/ToolShell'
import { HomePage } from './components/HomePage'
import { ProRoute } from './providers/PlanProvider'
import { getTool, type Tool } from './registry'
import { ToolSkeleton } from './components/layout/ToolSkeleton'

// React.lazy must not be called per render; cache one lazy component per tool.
const lazyCache = new Map<string, LazyExoticComponent<ComponentType>>()

function resolveLazyTool(tool: Tool): LazyExoticComponent<ComponentType> {
  const cached = lazyCache.get(tool.id)
  if (cached) return cached
  const created = lazy(tool.lazyComponent)
  lazyCache.set(tool.id, created)
  return created
}

function ToolRoute() {
  const { toolId } = useParams()
  const tool = getTool(toolId ?? '')
  if (!tool) return <Navigate to="/" replace />
  const ToolComponent = resolveLazyTool(tool)
  const metadataWarning = tool.metadataWarning ? <tool.metadataWarning /> : null
  return (
    <ProRoute required={tool.plan}>
      <Suspense fallback={<ToolSkeleton />}>
        <ToolShell tool={tool} metadataWarning={metadataWarning}>
          <ToolComponent />
        </ToolShell>
      </Suspense>
    </ProRoute>
  )
}

// Upgrade placeholder — the redirect target for pro-gated routes.
function UpgradePage() {
  return (
    <div className="upgrade-page">
      <h1>Upgrade to Pro</h1>
      <p>This tool requires a Pro plan. Upgrades are coming soon.</p>
    </div>
  )
}

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'tools/:toolId', element: <ToolRoute /> },
      { path: 'image-converter', element: <Navigate to="/tools/image-converter" replace /> },
      { path: 'icon-generator', element: <Navigate to="/tools/icon-generator" replace /> },
      { path: 'image-resizer', element: <Navigate to="/tools/image-resizer" replace /> },
      { path: 'upgrade', element: <UpgradePage /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]

export const appRouter = createBrowserRouter(routes)
