import React from 'react'
import './styles.css'

export type NavItem = {
  path: string
  title: string
}

export type LayoutProps = {
  nav: NavItem[]
  activePath?: string
  onNavigate?: (path: string) => void
  children: React.ReactNode
}

export function Layout({ nav, activePath, onNavigate, children }: LayoutProps) {
  return (
    <div className="docz-shell">
      <aside className="docz-sidebar">
        <div className="docz-logo">DocZ</div>
        <nav className="docz-nav">
          {nav.map((item) => (
            <a
              key={item.path}
              className={`docz-link${activePath === item.path ? ' is-active' : ''}`}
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
              }}
            >
              {item.title}
            </a>
          ))}
        </nav>
      </aside>
      <main className="docz-content">{children}</main>
    </div>
  )
}
