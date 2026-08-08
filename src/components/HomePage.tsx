import { Link } from 'react-router-dom'
import { tools, type Tool } from '../registry'
import { ProBadge } from '../providers/PlanProvider'
import { Card } from './ui/Card'

interface ToolCardProps {
  tool: Tool
}

export function ToolCard({ tool }: ToolCardProps) {
  return (
    <Card className="tool-card">
      <Link to={tool.route} className="tool-card__link">
        <tool.icon size={28} />
        <h2 className="tool-card__name">{tool.name}</h2>
        <p className="tool-card__description">{tool.description}</p>
        {tool.plan === 'pro' && <ProBadge />}
      </Link>
    </Card>
  )
}

interface HomePageProps {
  /** Test seam; production renders the registry list by default. */
  toolList?: Tool[]
}

export function HomePage({ toolList = tools }: HomePageProps) {
  return (
    <section aria-label="Tools" className="home-page">
      <h1 className="home-page__title">Tools</h1>
      <div className="home-grid">
        {toolList.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </section>
  )
}
