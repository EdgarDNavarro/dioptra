import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useTheme } from '../../providers/ThemeProvider'
import { tools } from '../../registry'
import { Button } from '../ui/Button'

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
          {tools.map((tool) => (
            <NavLink
              key={tool.id}
              to={tool.route}
              className={({ isActive }) =>
                isActive ? 'sidebar-link sidebar-link--active' : 'sidebar-link'
              }
            >
              <tool.icon size={18} />
              <span>{tool.name}</span>
            </NavLink>
          ))}
        </nav>
        <div className="app-shell__footer">
          <Button variant="ghost" size="sm" onClick={toggle}>
            Theme: {theme}
          </Button>
        </div>
      </aside>
      <main className="app-shell__main">{children ?? <Outlet />}</main>
    </div>
  )
}
