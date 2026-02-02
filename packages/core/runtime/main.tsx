import React from 'react'
import { createRoot } from 'react-dom/client'
import { MDXProvider } from '@mdx-js/react'
import { Layout, ui as themeUI } from '@docz/theme'
import { DoczUIProvider, createMDXComponents, mergeUI } from '@docz/ui'
import { baseDir, pages } from 'virtual:docz-pages'
import { plugins } from 'virtual:docz-plugins'

type PageModule = {
  default: React.ComponentType
  frontmatter?: {
    title?: string
    description?: string
    sidebarLabel?: string
    sidebarSection?: string
    sidebarPosition?: number
    order?: number
  }
}

type Route = {
  path: string
  title: string
  navLabel: string
  description?: string
  order: number
  groupOrder?: number
  section?: string
  sectionOrder?: number
  segments: string[]
  isIndex: boolean
  component: React.ComponentType
}

type NavLink = {
  type: 'link'
  path: string
  title: string
  order: number
}

type NavGroup = {
  type: 'group'
  title: string
  path?: string
  items: NavItem[]
  order: number
}

type NavItem = NavLink | NavGroup

const pageModules = pages as Record<string, PageModule>
const routes = buildRoutes(pageModules, baseDir)
const nav = buildNav(routes)
const ui = mergeUI(mergePluginUI(themeUI, plugins))
const pluginComponents = mergePluginComponents(plugins)
const mdxComponents = {
  ...pluginComponents,
  ...createMDXComponents(ui)
}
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
    if (!route) return
    document.title = route.title ? `${route.title} · DocZ` : 'DocZ'
    updateMetaDescription(route.description)
  }, [route])

  const Content = routes.length === 0 ? EmptyState : route?.component ?? NotFound

  return (
    <DoczUIProvider ui={ui}>
      <Layout
        nav={nav}
        activePath={pathname}
        onNavigate={(path) => {
          if (path === pathname) return
          window.history.pushState({}, '', path)
          setPathname(path)
        }}
      >
        <MDXProvider components={mdxComponents}>
          <Content />
        </MDXProvider>
      </Layout>
    </DoczUIProvider>
  )
}

createRoot(document.getElementById('root')!).render(<App />)

function buildRoutes(pages: Record<string, PageModule>, docsRoot: string): Route[] {
  return Object.entries(pages)
    .map(([filePath, mod]) => {
      const path = toRoute(filePath, docsRoot)
      const { segments, isIndex } = extractSegments(filePath, docsRoot)
      const frontmatterTitle = mod.frontmatter?.title?.trim()
      const frontmatterLabel = mod.frontmatter?.sidebarLabel?.trim()
      const description = mod.frontmatter?.description?.trim()
      const sidebarSection = mod.frontmatter?.sidebarSection?.trim()
      const sidebarPosition =
        typeof mod.frontmatter?.sidebarPosition === 'number'
          ? mod.frontmatter.sidebarPosition
          : undefined
      const order = mod.frontmatter?.order ?? Number.POSITIVE_INFINITY
      return {
        path,
        title: frontmatterTitle || toTitle(path),
        navLabel: frontmatterLabel || frontmatterTitle || toTitle(path),
        description: description || undefined,
        order,
        groupOrder: sidebarPosition,
        section: sidebarSection,
        sectionOrder: sidebarPosition,
        segments,
        isIndex,
        component: mod.default
      }
    })
    .sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order
      return a.path.localeCompare(b.path)
    })
}

function buildNav(routes: Route[]): NavItem[] {
  const root: NavGroup = { type: 'group', title: 'root', items: [], order: Number.POSITIVE_INFINITY }
  const groupIndex = new Map<string, NavGroup>()

  const getGroup = (key: string, title: string, parent: NavGroup) => {
    const existing = groupIndex.get(key)
    if (existing) return existing
    const group: NavGroup = {
      type: 'group',
      title,
      items: [],
      order: Number.POSITIVE_INFINITY
    }
    groupIndex.set(key, group)
    parent.items.push(group)
    return group
  }

  for (const route of routes) {
    if (route.segments.length === 0) {
      if (route.section) {
        const key = `section:${route.section.toLowerCase()}`
        const sectionGroup = getGroup(key, route.section, root)
        sectionGroup.items.push({
          type: 'link',
          path: route.path,
          title: route.navLabel,
          order: route.order
        })
        const candidate = route.sectionOrder ?? route.order
        sectionGroup.order = Math.min(sectionGroup.order, candidate)
      } else {
        root.items.push({
          type: 'link',
          path: route.path,
          title: route.navLabel,
          order: route.order
        })
      }
      continue
    }

    const groupSegments = route.isIndex ? route.segments : route.segments.slice(0, -1)
    const leafSegment = route.isIndex ? undefined : route.segments[route.segments.length - 1]

    let parent = root
    let currentPath = ''
    for (const segment of groupSegments) {
      currentPath += `/${segment}`
      const key = `path:${currentPath}`
      parent = getGroup(key, toTitle(segment), parent)
    }

    if (route.isIndex) {
      parent.title = route.navLabel
      parent.path = route.path
      const candidate = route.groupOrder ?? route.order
      parent.order = Math.min(parent.order, candidate)
      continue
    }

    parent.items.push({
      type: 'link',
      path: route.path,
      title: route.navLabel || (leafSegment ? toTitle(leafSegment) : route.title),
      order: route.order
    })
  }

  finalizeNavOrder(root)
  sortNav(root)
  return root.items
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

function extractSegments(filePath: string, docsRoot: string) {
  let rel = stripFsPrefix(filePath).replace(docsRoot, '')
  if (rel.startsWith('/')) rel = rel.slice(1)
  rel = rel.replace(/\.(md|mdx)$/, '')
  const isIndex = rel === 'index' || rel.endsWith('/index')
  const segments = rel.split('/').filter(Boolean)
  if (isIndex && segments[segments.length - 1] === 'index') {
    segments.pop()
  }
  return { segments, isIndex }
}

function stripFsPrefix(filePath: string): string {
  const fsPrefix = '/@fs/'
  return filePath.startsWith(fsPrefix) ? filePath.slice(fsPrefix.length - 1) : filePath
}

function updateMetaDescription(description?: string) {
  const existing = document.querySelector('meta[name=\"description\"]') as HTMLMetaElement | null
  if (!description) {
    if (existing?.dataset.docz === 'true') {
      existing.remove()
    }
    return
  }

  if (existing) {
    existing.setAttribute('content', description)
    return
  }

  const meta = document.createElement('meta')
  meta.setAttribute('name', 'description')
  meta.setAttribute('content', description)
  meta.dataset.docz = 'true'
  document.head.appendChild(meta)
}

function toTitle(pathname: string): string {
  if (pathname === '/') return 'Home'
  const last = pathname.split('/').filter(Boolean).pop() ?? ''
  return last
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function finalizeNavOrder(node: NavGroup): number {
  if (node.items.length === 0) return node.order
  let min = node.order
  for (const item of node.items) {
    if (item.type === 'group') {
      min = Math.min(min, finalizeNavOrder(item))
    } else {
      min = Math.min(min, item.order)
    }
  }
  node.order = min
  return min
}

function sortNav(node: NavGroup) {
  node.items.sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order
    return a.title.localeCompare(b.title)
  })
  for (const item of node.items) {
    if (item.type === 'group') sortNav(item)
  }
}

function mergePluginUI(
  themeOverrides: Partial<import('@docz/ui').UIComponents> | undefined,
  pluginList: Array<{ ui?: Partial<import('@docz/ui').UIComponents> } | undefined>
) {
  const merged: Partial<import('@docz/ui').UIComponents> = {}

  for (const plugin of pluginList) {
    if (!plugin?.ui) continue
    Object.assign(merged, plugin.ui)
  }

  if (themeOverrides) {
    Object.assign(merged, themeOverrides)
  }

  return merged
}

function mergePluginComponents(
  pluginList: Array<{ components?: Record<string, React.ComponentType<any>> } | undefined>
) {
  const merged: Record<string, React.ComponentType<any>> = {}

  for (const plugin of pluginList) {
    if (!plugin?.components) continue
    Object.assign(merged, plugin.components)
  }

  return merged
}
