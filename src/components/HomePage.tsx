import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, Upload, Download, SlidersHorizontal, Lock } from 'lucide-react'
import Balatro from '../components/balatro/Balatro'
import MoltenMetal from '../components/molten-metal/MoltenMetal'
import Topography from '../components/topography/Topography'
import StrokeText from '../components/stroke-text/StrokeText'
import { tools, getComingSoonTools, type Tool } from '../registry'
import { ProBadge } from '../providers/PlanProvider'

interface ToolCardProps { tool: Tool }

export function ToolCard({ tool }: ToolCardProps) {
  return (
    <div className="tool-card cursor-target">
      <Link to={tool.route} className="tool-card__link">
        <div className="tool-card__icon-row">
          <tool.icon size={24} aria-hidden="true" />
          {tool.plan === 'pro' && <ProBadge />}
        </div>
        <h2 className="tool-card__name">{tool.name}</h2>
        <p className="tool-card__description">{tool.description}</p>
      </Link>
    </div>
  )
}

function ComingSoonCard({ tool }: { tool: Tool }) {
  return (
    <div className="tool-card tool-card--locked">
      <div className="tool-card__link">
        <div className="tool-card__icon-row">
          <tool.icon size={24} aria-hidden="true" />
          <Lock size={14} className="tool-card__lock" aria-label="Coming soon" />
        </div>
        <h2 className="tool-card__name">{tool.name}</h2>
        <p className="tool-card__description">{tool.description}</p>
      </div>
    </div>
  )
}

const HOW_IT_WORKS_STEPS = [
  {
    number: '01',
    icon: Upload,
    title: 'Drop or pick a file',
    body: 'Drag any image onto the converter. Batch processing, HEIC support — no uploads needed.',
  },
  {
    number: '02',
    icon: SlidersHorizontal,
    title: 'Choose your output',
    body: 'Pick your target format, tweak quality, select a background for transparent images.',
  },
  {
    number: '03',
    icon: Download,
    title: 'Download and go',
    body: 'Download individual files or grab everything as a ZIP. Your files never leave your machine.',
  },
]

export function HomePage() {
  const comingSoon = getComingSoonTools()
  const [bgIndex] = useState(() => Math.floor(Math.random() * 3))

  const backgrounds = [
    <Balatro
      key="balatro"
      color1="#DE443B"
      color2="#006BB4"
      color3="#162325"
      isRotate={false}
      mouseInteraction={false}
      pixelFilter={1000}
    />,
    <MoltenMetal
      key="molten"
      color1="#7c3aed"
      color2="#a855f7"
      color3="#e9d5ff"
      speed={0.35}
      scale={4}
      detail={3}
      glow={1.6}
      coreSize={0.1}
      swirl={1}
      fold={-0.2}
      blackPoint={0.05}
      brightness={1.3}
      colorMode="molten"
      grain={true}
      grainIntensity={0.05}
      mouseInteraction={true}
      mouseStrength={0.3}
      opacity={1.0}
    />,
    <Topography
      key="topography"
      lowColor="#7c3aed"
      midColor="#a855f7"
      highColor="#e9d5ff"
      speed={0.35}
      morphAmount={3.0}
      morphSpeed={0.05}
      bands={2.0}
      thickness={0.01}
      scale={1.0}
      pixelSize={1.0}
      glow={0.5}
      colorMode="elevation"
      contrast={3.0}
      brightness={1.0}
      fillBands={false}
      opacity={1.0}
      grain={true}
      grainIntensity={0.05}
      mouseInteraction={true}
      mouseRadius={0.3}
      mouseStrength={0.4}
    />,
  ]

  return (
    <>
      <section className="hero">
        <div className="hero__bg">
          {backgrounds[bgIndex]}
        </div>
        <div className="hero__overlay" />
        <div className="hero__inner">
          <h1 className="hero__headline">
            <StrokeText
              text="Transform anything."
              strokeColor="#a855f7"
              fillColor="#fff"
              strokeWidth={1.2}
              drawDuration={1.4}
              fillDelay={0.15}
              stagger={0.04}
              ease="power2.out"
              trigger="mount"
              fillMode="wipe"
              fontSize={64}
              fontWeight={800}
              letterSpacing={-2}
            />
            <span>Nothing leaves your device.</span>
          </h1>
          <p className="hero__subtext">
            Convert images, compress PDFs, generate icons — all client-side. 
            Private, instant, and free.
          </p>
          <a href="#tools" className="hero__cta cursor-target">
            Explore tools
            <ArrowDown size={18} aria-hidden="true" />
          </a>
        </div>
        <div className="hero__scroll">
          <ArrowDown size={20} aria-hidden="true" />
        </div>
      </section>

      <section className="section" id="tools" aria-label="Tools">
        <div className="section__inner">
          <h2 className="section__heading">Tools</h2>
          <div className="home-grid">
            {tools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-label="How it works">
        <div className="section__inner">
          <h2 className="section__heading">How it works</h2>
          <div className="how-it-works">
            {HOW_IT_WORKS_STEPS.map((step) => (
              <div key={step.title} className="step-card ">
                <span className="step-card__number">{step.number}</span>
                <step.icon size={28} aria-hidden="true" className="step-card__icon" />
                <h3 className="step-card__title">{step.title}</h3>
                <p className="step-card__body">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-label="Coming soon">
        <div className="section__inner">
          <h2 className="section__heading">Coming soon</h2>
          <div className="home-grid">
            {comingSoon.map((tool) => (
              <ComingSoonCard key={tool.id} tool={tool} />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export { HomePage as default }
