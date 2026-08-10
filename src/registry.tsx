import type { ComponentType } from 'react'
import { Image, FileText, Crop, AppWindow } from 'lucide-react'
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
  metadataWarning?: ComponentType
  comingSoon?: boolean
}

const IMAGE_CONVERTER: Tool = {
  id: 'image-converter',
  slug: 'image-converter',
  name: 'Image Converter',
  description: 'Transform PNG, JPEG, WebP, and AVIF — warm conversions right in your browser.',
  icon: Image,
  plan: 'free',
  route: '/tools/image-converter',
  lazyComponent: () => import('./tools/image-converter'),
  metadataWarning: MetadataWarning,
}

const PDF_COMPRESSOR: Tool = {
  id: 'pdf-compressor',
  slug: 'pdf-compressor',
  name: 'PDF Compressor',
  description: 'Shrink PDFs without losing fidelity. Everything stays local.',
  icon: FileText,
  plan: 'free',
  route: '',
  lazyComponent: async () => ({ default: () => null }),
  comingSoon: true,
}

const IMAGE_RESIZER: Tool = {
  id: 'image-resizer',
  slug: 'image-resizer',
  name: 'Image Resizer',
  description: 'Rescale to exact dimensions. Batch processing keeps your flow warm.',
  icon: Crop,
  plan: 'free',
  route: '/tools/image-resizer',
  lazyComponent: () => import('./tools/image-resizer'),
  metadataWarning: MetadataWarning,
}

const ICON_GENERATOR: Tool = {
  id: 'icon-generator',
  slug: 'icon-generator',
  name: 'Icon Generator',
  description: 'Craft app icons at classic sizes. 16x16 through 1024x1024.',
  icon: AppWindow,
  plan: 'free',
  route: '/tools/icon-generator',
  lazyComponent: () => import('./tools/icon-generator'),
  metadataWarning: MetadataWarning,
}

export const tools: Tool[] = [IMAGE_CONVERTER, ICON_GENERATOR, IMAGE_RESIZER]

const comingSoonTools: Tool[] = [PDF_COMPRESSOR]

export function getComingSoonTools(): Tool[] {
  return comingSoonTools
}

export function getTool(id: string): Tool | undefined {
  return tools.find((tool) => tool.id === id)
}
