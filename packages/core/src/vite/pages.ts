import path from 'node:path'
import fs from 'node:fs/promises'
import { normalizePath, type ViteDevServer } from 'vite'

export function doczPagesPlugin(docsDir: string) {
  const baseDir = normalizePath(path.resolve(docsDir))
  const virtualId = 'virtual:docz-pages'
  const resolvedId = '\0' + virtualId

  return {
    name: 'docz-pages',
    configureServer(server: ViteDevServer) {
      server.watcher.add(baseDir)
      const invalidate = () => {
        const mod = server.moduleGraph.getModuleById(resolvedId)
        if (mod) server.moduleGraph.invalidateModule(mod)
      }
      server.watcher.on('add', invalidate)
      server.watcher.on('unlink', invalidate)
      server.watcher.on('change', invalidate)
    },
    resolveId(id: string) {
      if (id === virtualId) return resolvedId
      return undefined
    },
    async load(id: string) {
      if (id !== resolvedId) return undefined
      const files = await collectFiles(baseDir)
      const imports: string[] = []
      const entries: string[] = []

      files.forEach((file, index) => {
        const variable = `page${index}`
        const importPath = toFsImport(file)
        imports.push(`import * as ${variable} from ${JSON.stringify(importPath)};`)
        entries.push(`${JSON.stringify(file)}: ${variable}`)
      })

      return [
        `export const baseDir = ${JSON.stringify(baseDir)};`,
        ...imports,
        `export const pages = { ${entries.join(', ')} };`
      ].join('\n')
    }
  }
}

async function collectFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true })
  const files: string[] = []

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(fullPath)))
      continue
    }
    if (entry.isFile() && /\.(md|mdx)$/.test(entry.name)) {
      files.push(normalizePath(fullPath))
    }
  }

  return files
}

function toFsImport(filePath: string): string {
  const normalized = normalizePath(filePath)
  return `/@fs${normalized.startsWith('/') ? '' : '/'}${normalized}`
}
