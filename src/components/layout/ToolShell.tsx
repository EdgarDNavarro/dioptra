import type { ReactNode } from 'react'
import type { Tool } from '../../registry'

interface ToolShellProps {
  tool: Tool
  /** Mount point for MetadataWarning (task 4.6) — renders statically in the work-area header. */
  metadataWarning?: ReactNode
  children?: ReactNode
}

export function ToolShell({ tool, metadataWarning = null, children }: ToolShellProps) {
  return (
    <div className="tool-shell">
      <header className="tool-shell__header">
        <h1 className="tool-shell__title">{tool.name}</h1>
        <div className="tool-shell__warning">{metadataWarning}</div>
      </header>
      <div className="tool-shell__content">{children}</div>
    </div>
  )
}
