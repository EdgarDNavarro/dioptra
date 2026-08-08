import type { ComponentType } from 'react'
import { MetadataWarning } from './tools/image-converter/components/MetadataWarning'

export type ToolPlan = 'free' | 'pro'

export interface IconProps {
  size?: number
}

export type ToolIcon = ComponentType<IconProps>

export interface Tool {
  id: string
  slug: string
  name: string
  description: string
  icon: ToolIcon
  plan: ToolPlan
  route: string
  lazyComponent: () => Promise<{ default: ComponentType }>
  /** Static header notice rendered in the ToolShell slot (design decision 9). */
  metadataWarning?: ComponentType
}

function ImageConverterIcon({ size = 24 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 7h11M11 3l4 4-4 4" />
      <path d="M20 17H9M13 13l-4 4 4 4" />
    </svg>
  )
}

const IMAGE_CONVERTER: Tool = {
  id: 'image-converter',
  slug: 'image-converter',
  name: 'Image Converter',
  description: 'Convert PNG, JPEG, WebP, and AVIF images right in your browser.',
  icon: ImageConverterIcon,
  plan: 'free',
  route: '/tools/image-converter',
  lazyComponent: () => import('./tools/image-converter'),
  metadataWarning: MetadataWarning,
}

export const tools: Tool[] = [IMAGE_CONVERTER]

export function getTool(id: string): Tool | undefined {
  return tools.find((tool) => tool.id === id)
}
