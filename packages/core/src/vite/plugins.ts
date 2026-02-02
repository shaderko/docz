import path from 'node:path'
import { normalizePath } from 'vite'
import type { DocZConfig } from '../types.js'

export function doczPluginsPlugin(cwd: string, plugins: DocZConfig['plugins']) {
  const virtualId = 'virtual:docz-plugins'
  const resolvedId = '\0' + virtualId

  const pluginModules = (plugins ?? []).filter(
    (plugin): plugin is string => typeof plugin === 'string'
  )

  const ignored = (plugins ?? []).filter((plugin) => typeof plugin !== 'string')
  if (ignored.length > 0) {
    console.warn(
      '[docz] Only string plugin entries are supported for runtime UI overrides. ' +
        'Inline plugin objects are ignored in the browser.'
    )
  }

  return {
    name: 'docz-plugins',
    resolveId(id: string) {
      if (id === virtualId) return resolvedId
      return undefined
    },
    load(id: string) {
      if (id !== resolvedId) return undefined

      const imports: string[] = []
      const entries: string[] = []

      pluginModules.forEach((spec, index) => {
        const variable = `plugin${index}`
        imports.push(`import ${variable} from ${JSON.stringify(resolveSpecifier(cwd, spec))};`)
        entries.push(variable)
      })

      return [
        ...imports,
        `export const plugins = [${entries.join(', ')}];`
      ].join('\n')
    }
  }
}

function resolveSpecifier(cwd: string, specifier: string) {
  if (specifier.startsWith('.') || specifier.startsWith('/')) {
    const absPath = path.resolve(cwd, specifier)
    const normalized = normalizePath(absPath)
    return `/@fs${normalized.startsWith('/') ? '' : '/'}${normalized}`
  }

  return specifier
}
