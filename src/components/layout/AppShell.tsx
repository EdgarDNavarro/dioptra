import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { Sun, Moon, Wrench } from 'lucide-react'
import { useTheme } from '../../providers/ThemeProvider'

interface AppShellProps { children?: ReactNode }

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/tools/image-converter', label: 'Tools' },
]

export function AppShell({ children }: AppShellProps) {
  const { theme, toggleTheme } = useTheme()
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const themeLabel = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <div className="app-shell">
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
                end={link.to === '/'}
                className={({ isActive }) =>
                  `${isActive ? 'header-link header-link--active' : 'header-link'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="site-header__actions">
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleTheme}
              aria-label={themeLabel}
            >
              <ThemeIcon size={16} aria-hidden="true" />
            </button>
          </div>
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
