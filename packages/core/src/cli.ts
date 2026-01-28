#!/usr/bin/env node
import path from 'node:path'
import { createServer, build } from 'vite'
import { loadConfig } from './config.js'
import { createViteConfig } from './vite.js'

async function run() {
  const [command] = process.argv.slice(2)
  const cwd = process.cwd()

  switch (command) {
    case 'dev': {
      const config = await loadConfig(cwd)
      const server = await createServer(createViteConfig(cwd, config))
      await server.listen()
      server.printUrls()
      return
    }
    case 'build': {
      const config = await loadConfig(cwd)
      await build(createViteConfig(cwd, config))
      return
    }
    case 'init': {
      await initProject(cwd)
      return
    }
    default: {
      printHelp()
      process.exit(command ? 1 : 0)
    }
  }
}

async function initProject(cwd: string) {
  const fs = await import('node:fs/promises')
  const configPath = path.join(cwd, 'docz.config.ts')
  const docsDir = path.join(cwd, 'docs')
  const docsIndex = path.join(docsDir, 'index.mdx')

  await fs.mkdir(docsDir, { recursive: true })

  try {
    await fs.access(configPath)
  } catch {
    await fs.writeFile(
      configPath,
      "import { defineConfig } from '@docz/core'\n\nexport default defineConfig({\n  title: 'DocZ',\n  docsDir: 'docs',\n  theme: '@docz/theme'\n})\n",
      'utf8'
    )
  }

  try {
    await fs.access(docsIndex)
  } catch {
    await fs.writeFile(
      docsIndex,
      "---\ntitle: Home\n---\n\n# Welcome to DocZ\n",
      'utf8'
    )
  }

  console.log('DocZ initialized. Run: docz dev')
}

function printHelp() {
  console.log(`DocZ v0.0.0\n\nCommands:\n  docz init\n  docz dev\n  docz build`)
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
