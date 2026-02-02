import path from 'node:path'
import fs from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import * as ts from 'typescript'
import type { DocZConfig } from './types.js'
import type { DocZPlugin, InitContext } from './plugin.js'
import { mergeUI } from '@docz/ui'
import type { PluggableList } from 'unified'

type PluginState = {
  ui: ReturnType<typeof mergeUI>
  components: Record<string, unknown>
  remarkPlugins: PluggableList
  rehypePlugins: PluggableList
}

export async function initializePlugins(cwd: string, config: DocZConfig) {
  const plugins = await resolvePlugins(cwd, config.plugins ?? [])
  validatePlugins(plugins)
  const ordered = orderPlugins(plugins)
  const state = createPluginState(ordered)
  const ctx = createInitContext(config, state)

  for (const plugin of ordered) {
    if (plugin.onInit) {
      await plugin.onInit(ctx)
    }
  }

  return {
    plugins: ordered,
    ctx,
    mdx: {
      remarkPlugins: state.remarkPlugins,
      rehypePlugins: state.rehypePlugins
    }
  }
}

async function resolvePlugins(cwd: string, entries: Array<DocZPlugin | string>) {
  const resolved: DocZPlugin[] = []

  for (const entry of entries) {
    if (typeof entry === 'string') {
      const plugin = await importPlugin(cwd, entry)
      if (plugin) resolved.push(plugin)
      continue
    }

    if (entry) resolved.push(entry)
  }

  return resolved
}

async function importPlugin(cwd: string, specifier: string): Promise<DocZPlugin | null> {
  const isPath = specifier.startsWith('.') || specifier.startsWith('/')
  if (isPath) {
    const absPath = path.resolve(cwd, specifier)
    const url = absPath.endsWith('.ts')
      ? pathToFileURL(await compileTsModule(cwd, absPath)).href
      : pathToFileURL(absPath).href
    const mod = await import(url + `?t=${Date.now()}`)
    const plugin = (mod.default ?? mod) as DocZPlugin | undefined
    return plugin ?? null
  }

  const mod = await import(specifier)
  return ((mod.default ?? mod) as DocZPlugin | undefined) ?? null
}

function createPluginState(plugins: DocZPlugin[]): PluginState {
  const state: PluginState = {
    ui: mergeUI(),
    components: {},
    remarkPlugins: [],
    rehypePlugins: []
  }

  for (const plugin of plugins) {
    if (plugin.ui) {
      Object.assign(state.ui, plugin.ui)
    }
    if (plugin.components) {
      Object.assign(state.components, plugin.components)
    }
    if (plugin.mdxPlugins?.remarkPlugins) {
      state.remarkPlugins.push(...plugin.mdxPlugins.remarkPlugins)
    }
    if (plugin.mdxPlugins?.rehypePlugins) {
      state.rehypePlugins.push(...plugin.mdxPlugins.rehypePlugins)
    }
  }

  return state
}

function createInitContext(config: DocZConfig, state: PluginState): InitContext {
  return {
    config,
    ui: state.ui,
    addUI: (override) => {
      Object.assign(state.ui, override ?? {})
    },
    addComponents: (override) => {
      Object.assign(state.components, override ?? {})
    },
    addRemarkPlugins: (plugins) => {
      state.remarkPlugins.push(...plugins)
    },
    addRehypePlugins: (plugins) => {
      state.rehypePlugins.push(...plugins)
    }
  }
}

function validatePlugins(plugins: DocZPlugin[]) {
  const names = new Set<string>()

  for (const plugin of plugins) {
    if (!plugin || typeof plugin !== 'object') {
      throw new Error('[docz] Invalid plugin entry. Expected an object.')
    }

    if (!plugin.name || typeof plugin.name !== 'string') {
      throw new Error('[docz] Plugin is missing a valid name.')
    }

    if (names.has(plugin.name)) {
      console.warn(`[docz] Duplicate plugin name: ${plugin.name}`)
    }
    names.add(plugin.name)

    if (plugin.extends && !Array.isArray(plugin.extends)) {
      throw new Error(
        `[docz] Plugin ${plugin.name} has invalid extends. Use an array of plugin names.`
      )
    }

    if (plugin.mdxPlugins?.remarkPlugins && !Array.isArray(plugin.mdxPlugins.remarkPlugins)) {
      throw new Error(
        `[docz] Plugin ${plugin.name} has invalid mdxPlugins.remarkPlugins. Use an array.`
      )
    }

    if (plugin.mdxPlugins?.rehypePlugins && !Array.isArray(plugin.mdxPlugins.rehypePlugins)) {
      throw new Error(
        `[docz] Plugin ${plugin.name} has invalid mdxPlugins.rehypePlugins. Use an array.`
      )
    }
  }
}

function orderPlugins(plugins: DocZPlugin[]): DocZPlugin[] {
  const byName = new Map<string, DocZPlugin>()
  for (const plugin of plugins) {
    if (!byName.has(plugin.name)) {
      byName.set(plugin.name, plugin)
    }
  }

  const visited = new Map<string, 'visiting' | 'done'>()
  const result: DocZPlugin[] = []

  function visit(plugin: DocZPlugin, stack: string[]) {
    const state = visited.get(plugin.name)
    if (state === 'done') return
    if (state === 'visiting') {
      const cycle = [...stack, plugin.name].join(' -> ')
      throw new Error(`[docz] Plugin dependency cycle detected: ${cycle}`)
    }

    visited.set(plugin.name, 'visiting')
    const deps = plugin.extends ?? []
    for (const depName of deps) {
      const dep = byName.get(depName)
      if (!dep) {
        throw new Error(
          `[docz] Plugin ${plugin.name} extends missing plugin: ${depName}`
        )
      }
      visit(dep, [...stack, plugin.name])
    }
    visited.set(plugin.name, 'done')
    result.push(plugin)
  }

  for (const plugin of plugins) {
    visit(plugin, [])
  }

  return result
}

async function compileTsModule(cwd: string, filePath: string) {
  const source = await fs.readFile(filePath, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX
    },
    fileName: path.basename(filePath)
  })

  const cacheDir = path.join(cwd, '.docz', 'cache', 'plugins')
  await fs.mkdir(cacheDir, { recursive: true })
  const hash = createHash('sha256').update(source).digest('hex').slice(0, 8)
  const outFile = path.join(cacheDir, `${sanitizeFileName(filePath)}_${hash}.mjs`)
  await fs.writeFile(outFile, compiled.outputText, 'utf8')
  return outFile
}

function sanitizeFileName(filePath: string) {
  return filePath.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}
