import React from 'react'
import './styles.css'
export { ui } from './ui.js'

export type NavLink = {
  type: 'link'
  path: string
  title: string
}

export type NavGroup = {
  type: 'group'
  title: string
  path?: string
  items: NavItem[]
}

export type NavItem = NavLink | NavGroup

export type LayoutProps = {
  nav: NavItem[]
  activePath?: string
  onNavigate?: (path: string) => void
  children: React.ReactNode
}

export function Layout({ nav, activePath, onNavigate, children }: LayoutProps) {
  const normalizedActivePath = normalizePathname(activePath)
  const toc = useTableOfContents(normalizedActivePath)
  const [theme, setTheme] = React.useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light'
    const stored = window.localStorage.getItem('docz-theme')
    if (stored === 'light' || stored === 'dark') return stored
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })
  const [menuOpen, setMenuOpen] = React.useState(false)

  React.useEffect(() => {
    if (typeof document === 'undefined') return
    document.documentElement.dataset.theme = theme
    window.localStorage.setItem('docz-theme', theme)
  }, [theme])

  const toggleTheme = React.useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }, [])

  const breadcrumbSegments = React.useMemo(() => {
    return buildBreadcrumb(normalizedActivePath, nav)
  }, [normalizedActivePath, nav])

  return (
    <div className="docz-shell" data-sidebar-open={menuOpen ? 'true' : 'false'}>
      <aside className="docz-sidebar">
        {/* Logo */}
        <div className="docz-sidebar-header">
          <div className="docz-logo">
            <div className="docz-logo-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </div>
            <div className="docz-logo-text">
              <span className="docz-logo-title">DocZ</span>
              <span className="docz-logo-version">v0.1.0</span>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="docz-search">
          <div className="docz-search-wrapper">
            <svg className="docz-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              className="docz-search-input"
              placeholder="Search docs..."
              readOnly
            />
            <kbd className="docz-search-kbd">{'\u2318'}K</kbd>
          </div>
        </div>

        {/* Navigation */}
        <nav className="docz-nav">
          {nav.map((item) => (
            <NavItemView
              key={item.type === 'link' ? item.path : item.title}
              item={item}
              activePath={normalizedActivePath}
              onNavigate={onNavigate}
              onClose={() => setMenuOpen(false)}
              depth={0}
            />
          ))}
        </nav>

        {/* Footer */}
        <div className="docz-sidebar-footer">
          <div className="docz-sidebar-footer-inner">
            Built with DocZ
          </div>
        </div>
      </aside>

      <div className="docz-main">
        {/* Mobile topbar */}
        <div className="docz-topbar">
          <button
            className="docz-menu-button"
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            Menu
          </button>
          <div className="docz-topbar-title">DocZ</div>
          <button
            className="docz-theme-toggle"
            onClick={toggleTheme}
            type="button"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>

        {/* Desktop header */}
        <header className="docz-header">
          <div className="docz-breadcrumb">
            <span className="docz-breadcrumb-segment">Docs</span>
            {breadcrumbSegments.map((seg, i) => (
              <React.Fragment key={i}>
                <span className="docz-breadcrumb-separator">/</span>
                {i === breadcrumbSegments.length - 1 ? (
                  <span className="docz-breadcrumb-current">{seg}</span>
                ) : (
                  <span className="docz-breadcrumb-segment">{seg}</span>
                )}
              </React.Fragment>
            ))}
          </div>
          <div className="docz-header-actions">
            <button
              className="docz-header-link"
              onClick={toggleTheme}
              type="button"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2" />
                  <path d="M12 20v2" />
                  <path d="m4.93 4.93 1.41 1.41" />
                  <path d="m17.66 17.66 1.41 1.41" />
                  <path d="M2 12h2" />
                  <path d="M20 12h2" />
                  <path d="m6.34 17.66-1.41 1.41" />
                  <path d="m19.07 4.93-1.41 1.41" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="docz-page" data-toc={toc.length > 0 ? 'true' : 'false'}>
          <div className="docz-article">
            <main className="docz-content">{children}</main>
          </div>
          {toc.length > 0 ? (
            <aside className="docz-toc">
              <div className="docz-toc-title">On this page</div>
              <nav>
                {toc.map((item) => (
                  <a
                    key={item.id}
                    className={`docz-toc-link depth-${item.depth}`}
                    href={`#${item.id}`}
                  >
                    {item.title}
                  </a>
                ))}
              </nav>
            </aside>
          ) : null}
        </div>
      </div>

      <button
        className="docz-overlay"
        type="button"
        aria-label="Close navigation"
        onClick={() => setMenuOpen(false)}
      />
    </div>
  )
}

/* ============================================================
   NavItemView — Recursive navigation renderer
   ============================================================ */

function NavItemView({
  item,
  activePath,
  onNavigate,
  onClose,
  depth
}: {
  item: NavItem
  activePath?: string
  onNavigate?: (path: string) => void
  onClose: () => void
  depth: number
}) {
  const currentPath = normalizePathname(activePath)

  if (item.type === 'link') {
    return (
      <a
        className={`docz-link${currentPath === item.path ? ' is-active' : ''}`}
        href={item.path}
        onClick={(event) => {
          if (!onNavigate) return
          if (
            event.button !== 0 ||
            event.metaKey ||
            event.altKey ||
            event.ctrlKey ||
            event.shiftKey
          ) {
            return
          }
          event.preventDefault()
          onNavigate(item.path)
          onClose()
        }}
      >
        {item.title}
      </a>
    )
  }

  const isBranchActive = isActiveBranch(item, currentPath)
  const [open, setOpen] = React.useState(() =>
    depth === 0 ? true : isBranchActive
  )

  React.useEffect(() => {
    if (isBranchActive) setOpen(true)
  }, [isBranchActive])

  return (
    <div
      className="docz-nav-group"
      data-depth={depth}
      data-open={open ? 'true' : 'false'}
    >
      <button
        className="docz-nav-title"
        type="button"
        onClick={() => {
          if (item.items.length > 0) {
            setOpen((v) => !v)
          }
          if (item.path && onNavigate) {
            onNavigate(item.path)
            onClose()
          }
        }}
      >
        <span className="docz-nav-title-text">
          {item.path ? (
            <span
              className={`docz-nav-title-link${
                currentPath === item.path ? ' is-active' : ''
              }`}
            >
              {item.title}
            </span>
          ) : (
            item.title
          )}
        </span>
        {item.items.length > 0 ? (
          <svg
            className="docz-nav-chevron"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        ) : null}
      </button>
      <div className="docz-nav-items">
        {item.items.map((child) => (
          <NavItemView
            key={child.type === 'link' ? child.path : child.title}
            item={child}
            activePath={currentPath}
            onNavigate={onNavigate}
            onClose={onClose}
            depth={depth + 1}
          />
        ))}
      </div>
    </div>
  )
}

/* ============================================================
   Helpers
   ============================================================ */

function normalizePathname(pathname?: string) {
  if (!pathname) return '/'
  const clean = pathname.replace(/\/$/, '')
  return clean === '' ? '/' : clean
}

function isActiveBranch(item: NavItem, activePath?: string): boolean {
  const currentPath = normalizePathname(activePath)
  if (item.type === 'link') {
    return item.path === currentPath
  }

  if (item.path) {
    if (currentPath === item.path) return true
    if (currentPath.startsWith(`${item.path}/`)) return true
  }

  return item.items.some((child) => isActiveBranch(child, currentPath))
}

function buildBreadcrumb(path: string, nav: NavItem[]): string[] {
  if (path === '/') return ['Home']

  const segments = path.split('/').filter(Boolean)
  return segments.map((seg) =>
    seg
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  )
}

type TocItem = {
  id: string
  title: string
  depth: 2 | 3
}

function useTableOfContents(activePath?: string) {
  const [items, setItems] = React.useState<TocItem[]>([])

  React.useEffect(() => {
    if (typeof document === 'undefined') return
    const container = document.querySelector('.docz-content')
    if (!container) {
      setItems([])
      return
    }

    const collect = () => {
      const headings = Array.from(container.querySelectorAll('h2, h3'))
      const next = headings
        .map((heading) => {
          const id = heading.getAttribute('id') ?? ''
          const title = heading.textContent?.trim() ?? ''
          const depth = heading.tagName === 'H3' ? 3 : 2
          return { id, title, depth } as TocItem
        })
        .filter((item) => item.id && item.title)
      setItems(next)
    }

    collect()
    const observer = new MutationObserver(() => collect())
    observer.observe(container, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [activePath])

  return items
}
