import path from 'node:path'
import fs from 'node:fs'
import { normalizePath } from 'vite'
import type { DocZConfig } from './types.js'

export function resolveThemeId(cwd: string, config: DocZConfig) {
  const themeId = config.theme ?? '@docz/theme'
  if (themeId !== '@docz/theme') return themeId

  const localSrc = path.join(cwd, 'packages', 'theme', 'src')
  if (fs.existsSync(localSrc)) {
    return normalizePath(localSrc)
  }

  return themeId
}

export function resolveThemeAlias(cwd: string, config: DocZConfig) {
  const themeId = config.theme ?? '@docz/theme'
  if (themeId !== '@docz/theme') return undefined

  const localSrc = path.join(cwd, 'packages', 'theme', 'src')
  if (fs.existsSync(localSrc)) {
    return {
      '@docz/theme': normalizePath(localSrc)
    }
  }

  return undefined
}
