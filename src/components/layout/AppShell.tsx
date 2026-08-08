import type { ReactNode } from 'react'
import { useTheme } from '../../providers/ThemeProvider'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'

interface AppShellProps {
  children?: ReactNode
}

export function AppShell({ children }: AppShellProps) {
  const { theme, toggle } = useTheme()
  return (
    <div className="app-shell">
      <aside className="app-shell__sidebar">
        <div className="app-shell__brand">Dioptra</div>
        <nav className="app-shell__nav" aria-label="Tools">
          <span className="app-shell__nav-heading">Tools</span>
        </nav>
        <div className="app-shell__footer">
          <Button variant="ghost" size="sm" onClick={toggle}>
            Theme: {theme}
          </Button>
        </div>
      </aside>
      <main className="app-shell__main">
        {children ?? (
          <Card>
            <p className="app-shell__placeholder">Pick a tool to get started</p>
          </Card>
        )}
      </main>
    </div>
  )
}
