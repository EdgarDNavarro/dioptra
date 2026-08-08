import type { ReactNode } from 'react'

interface TooltipProps {
  label: string
  children: ReactNode
}

/** Hover/focus bubble around any content (used for disabled AVIF in PR4). */
export function Tooltip({ label, children }: TooltipProps) {
  return (
    <span className="tooltip">
      <span className="tooltip__target">{children}</span>
      <span className="tooltip__bubble" role="tooltip">
        {label}
      </span>
    </span>
  )
}
