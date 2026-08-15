import type { ReactNode } from 'react'
import type { Tool } from '../../registry'

interface ToolShellProps {
  tool: Tool
  metadataWarning?: ReactNode
  children?: ReactNode
}

export function ToolShell({ tool, metadataWarning = null, children }: ToolShellProps) {
  const Icon = tool.icon as React.ComponentType<{ size?: number; 'aria-hidden'?: boolean }>

  return (
    <div className="tool-shell">
      <header className="tool-shell__header">
        <div className="tool-shell__hero">
          <div className="tool-shell__icon">
            <Icon size={24} aria-hidden />
          </div>
          <div className="tool-shell__titles">
            <h1 className="tool-shell__title">{tool.name}</h1>
            <p className="tool-shell__description">{tool.description}</p>
          </div>
        </div>
        <div className="tool-shell__warning">{metadataWarning}</div>
      </header>
      <div className="tool-shell__content">{children}</div>
    </div>
  )
}
