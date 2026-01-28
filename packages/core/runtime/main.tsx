import React from 'react'
import { createRoot } from 'react-dom/client'
import { Layout } from '@docz/theme'
import { baseDir, pages } from 'virtual:docz-pages'

type PageModule = {
  default: React.ComponentType
  frontmatter?: {
    title?: string
    description?: string
    order?: number
  }
}

type Route = {
  path: string
  title: string
  order: number
  component: React.ComponentType
}

const pageModules = pages as Record<string, PageModule>
const routes = buildRoutes(pageModules, baseDir)
const NotFound = () => <p>Page not found.</p>
const EmptyState = () => (
  <div className="docz-empty">
    <h2>No docs found</h2>
    <p>DocZ did not resolve any MDX files for the current project.</p>
    <div className="docz-empty-meta">
      <div>
        <strong>docsDir</strong>
        <span>{baseDir}</span>
      </div>
      <div>
        <strong>matched files</strong>
        <span>{Object.keys(pageModules).length}</span>
      </div>
      <div>
        <strong>url</strong>
        <span>{window.location.pathname}</span>
      </div>
    </div>
  </div>
)

function App() {
  const [pathname, setPathname] = React.useState(() => window.location.pathname)
  const route = resolveRoute(routes, pathname)

  React.useEffect(() => {
    const handlePop = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', handlePop)
    return () => window.removeEventListener('popstate', handlePop)
  }, [])

  React.useEffect(() => {
    if (route) {
      document.title = route.title ? `${route.title} · DocZ` : 'DocZ'
    }
  }, [route])

  const Content = routes.length === 0 ? EmptyState : route?.component ?? NotFound

  return (
    <Layout
      nav={routes}
      activePath={pathname}
      onNavigate={(path) => {
        if (path === pathname) return
        window.history.pushState({}, '', path)
        setPathname(path)
      }}
    >
      <Content />
    </Layout>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

function buildRoutes(pages: Record<string, PageModule>, docsRoot: string): Route[] {
  return Object.entries(pages)
    .map(([filePath, mod]) => {
      const path = toRoute(filePath, docsRoot)
      const frontmatterTitle = mod.frontmatter?.title?.trim()
      const order = mod.frontmatter?.order ?? Number.POSITIVE_INFINITY
      return {
        path,
        title: frontmatterTitle || toTitle(path),
        order,
        component: mod.default
      }
    })
    .sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order
      return a.path.localeCompare(b.path)
    })
}

function resolveRoute(routes: Route[], pathname: string): Route | undefined {
  const clean = pathname.replace(/\/$/, '') || '/'
  return routes.find((route) => route.path === clean)
}

function toRoute(filePath: string, docsRoot: string): string {
  let rel = stripFsPrefix(filePath).replace(docsRoot, '')
  if (rel.startsWith('/')) rel = rel.slice(1)
  rel = rel.replace(/\.(md|mdx)$/, '')
  if (rel === 'index') return '/'
  if (rel.endsWith('/index')) rel = rel.slice(0, -'/index'.length)
  return rel ? `/${rel}` : '/'
}

function stripFsPrefix(filePath: string): string {
  const fsPrefix = '/@fs/'
  return filePath.startsWith(fsPrefix) ? filePath.slice(fsPrefix.length - 1) : filePath
}

function toTitle(pathname: string): string {
  if (pathname === '/') return 'Home'
  const last = pathname.split('/').filter(Boolean).pop() ?? ''
  return last
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}
