import type { ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { Wrench } from 'lucide-react'
import { getTool } from '../../registry'
import { ToolsMenu } from '../tools-menu/ToolsMenu'
import TargetCursor from '../target-cursor/TargetCursor'

interface AppShellProps { children?: ReactNode }

const NAV_LINKS = [
  { to: '/', label: 'Home' },
]

export function AppShell({ children }: AppShellProps) {
  const location = useLocation()
  const toolId = location.pathname.startsWith('/tools/') ? location.pathname.split('/')[2] : null
  const tool = toolId ? getTool(toolId) : null

  return (
    <div>
      <TargetCursor />
      <header className="site-header">
        <div className="site-header__inner">
          <NavLink to="/" className="site-header__brand" aria-label="Dioptra home">
            <Wrench size={20} aria-hidden="true" />
            <span>Dioptra</span>
          </NavLink>

          <nav className="site-header__nav" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end
                className={({ isActive }) =>
                  `${isActive ? 'header-link header-link--active cursor-target' : 'header-link cursor-target'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <ToolsMenu />
          </nav>
        </div>
      </header>
      <main className="app-main">{children ?? <Outlet />}</main>
      <footer className="site-footer">
        <div className="site-footer__inner">
          <div className="site-footer__brand">
            <Wrench size={14} aria-hidden="true" />
            <span>Dioptra</span>
          </div>
          <p className="site-footer__copy">
            Client-side transformations. Nothing ever leaves your browser.
          </p>
        </div>
      </footer>
    </div>
  )
}
