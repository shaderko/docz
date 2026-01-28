import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import * as ts from 'typescript'
import type { DocZConfig } from './types.js'

const DEFAULT_CONFIG: Required<Pick<DocZConfig, 'docsDir' | 'theme'>> = {
  docsDir: 'docs',
  theme: '@docz/theme'
}

const CONFIG_FILES = [
  'docz.config.ts',
  'docz.config.mjs',
  'docz.config.js'
]

export async function loadConfig(cwd: string): Promise<DocZConfig> {
  const configPath = await findConfigPath(cwd)
  if (!configPath) {
    return { ...DEFAULT_CONFIG }
  }

  const userConfig = await importConfig(configPath, cwd)
  return {
    ...DEFAULT_CONFIG,
    ...userConfig
  }
}

async function findConfigPath(cwd: string): Promise<string | null> {
  for (const name of CONFIG_FILES) {
    const fullPath = path.join(cwd, name)
    try {
      await fs.access(fullPath)
      return fullPath
    } catch {
      continue
    }
  }
  return null
}

async function importConfig(filePath: string, cwd: string): Promise<DocZConfig> {
  if (filePath.endsWith('.ts')) {
    return importTsConfig(filePath, cwd)
  }

  const url = pathToFileURL(filePath).href
  const mod = await import(url)
  return (mod.default ?? mod) as DocZConfig
}

async function importTsConfig(filePath: string, cwd: string): Promise<DocZConfig> {
  const source = await fs.readFile(filePath, 'utf8')
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX
    },
    fileName: path.basename(filePath)
  })

  const cacheDir = path.join(cwd, '.docz', 'cache')
  await fs.mkdir(cacheDir, { recursive: true })
  const outFile = path.join(cacheDir, 'docz.config.mjs')
  await fs.writeFile(outFile, compiled.outputText, 'utf8')

  const url = pathToFileURL(outFile).href + `?t=${Date.now()}`
  const mod = await import(url)
  return (mod.default ?? mod) as DocZConfig
}
