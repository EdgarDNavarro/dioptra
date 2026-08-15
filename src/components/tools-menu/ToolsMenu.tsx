import { useState, useRef, useLayoutEffect, useCallback, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Image, FileText, Sparkles, Film, AppWindow, Crop } from 'lucide-react'
import { gsap } from 'gsap'
import './ToolsMenu.css'

interface ToolLink {
  label: string
  description: string
  to: string
  icon: React.ComponentType<{ size?: number }>
}

interface ToolCategory {
  label: string
  links: ToolLink[]
}

const CATEGORIES: ToolCategory[] = [
  {
    label: 'Images',
    links: [
      { label: 'Image Converter', description: 'PNG, JPEG, WebP, AVIF', to: '/tools/image-converter', icon: Image },
      { label: 'Icon Generator', description: 'App icons + favicon', to: '/tools/icon-generator', icon: AppWindow },
      { label: 'Image Resizer', description: 'Batch resize, 5 modes', to: '/tools/image-resizer', icon: Crop },
    ],
  },
  {
    label: 'PDF',
    links: [
      { label: 'PDF Compressor', description: 'Shrink without losing fidelity', to: '/tools/pdf-compressor', icon: FileText },
    ],
  },
  {
    label: 'AI',
    links: [],
  },
  {
    label: 'Video',
    links: [],
  },
]

export function ToolsMenu() {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)

  const createTimeline = useCallback(() => {
    const menu = menuRef.current
    const overlay = overlayRef.current
    if (!menu || !overlay) return null

    gsap.set(menu, { opacity: 0, y: -8 })
    gsap.set(overlay, { opacity: 0 })

    const tl = gsap.timeline({ paused: true })
    tl.to(overlay, { opacity: 1, duration: 0.2, ease: 'power2.out' }, 0)
    tl.to(menu, { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out' }, 0.05)
    return tl
  }, [])

  useLayoutEffect(() => {
    tlRef.current = createTimeline()
    return () => { tlRef.current?.kill(); tlRef.current = null }
  }, [createTimeline])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const toggle = useCallback(() => {
    const tl = tlRef.current
    if (!tl) { setOpen((p) => !p); return }
    if (!open) {
      setOpen(true)
      tl.play(0)
    } else {
      tl.eventCallback('onReverseComplete', () => setOpen(false))
      tl.reverse()
    }
  }, [open])

  const close = useCallback(() => {
    if (!open) return
    const tl = tlRef.current
    if (!tl) { setOpen(false); return }
    tl.eventCallback('onReverseComplete', () => setOpen(false))
    tl.reverse()
  }, [open])

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`header-link cursor-target ${open ? 'header-link--active' : ''}`}
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="true"
      >
        Tools
      </button>

      <div
        ref={overlayRef}
        className={`tools-menu-overlay ${open ? 'tools-menu-overlay--visible' : ''}`}
        onClick={close}
        aria-hidden={!open}
      />

      <div ref={menuRef} className={`tools-menu ${open ? 'tools-menu--visible' : ''}`} role="menu" aria-hidden={!open}>
        {CATEGORIES.map((cat) => (
          <div key={cat.label} className="tools-menu__column">
            <span className="tools-menu__category">{cat.label}</span>
            {cat.links.length > 0 ? (
              cat.links.map((link) => {
                const Icon = link.icon
                return (
                  <Link key={link.to} to={link.to} className="tools-menu__link cursor-target" onClick={close} role="menuitem">
                    <span className="tools-menu__link-icon">
                      <Icon size={14} />
                    </span>
                    <span className="tools-menu__link-text">
                      <span className="tools-menu__link-label">{link.label}</span>
                      <span className="tools-menu__link-desc">{link.description}</span>
                    </span>
                  </Link>
                )
              })
            ) : (
              <span className="tools-menu__coming">Coming soon</span>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
