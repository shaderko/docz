import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { defineConfig, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import rehypePrettyCode from 'rehype-pretty-code'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import type { DocZConfig } from './types.js'
import type { Pluggable, PluggableList } from 'unified'
import { doczPagesPlugin } from './vite/pages.js'
import { doczPluginsPlugin } from './vite/plugins.js'

type MdxPluginState = {
  remarkPlugins: PluggableList
  rehypePlugins: PluggableList
}

export function createViteConfig(
  cwd: string,
  config: DocZConfig,
  mdxPlugins?: MdxPluginState
): UserConfig {
  const packageRoot = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
  const runtimeRoot = path.join(packageRoot, 'runtime')
  const docsDir = path.resolve(cwd, config.docsDir ?? 'docs')
  const themeId = config.theme ?? '@docz/theme'

  const themePackageRoot = themeId === '@docz/theme' ? resolvePackageRoot(cwd, themeId) : undefined
  const themeSrcPath = themePackageRoot ? path.join(themePackageRoot, 'src') : undefined
  const themePath = themeSrcPath && fs.existsSync(themeSrcPath) ? themeSrcPath : undefined

  const frontmatterPlugin: Pluggable = [remarkMdxFrontmatter, { name: 'frontmatter' }]
  const prettyCodePlugin: Pluggable = [
    rehypePrettyCode,
    {
      theme: {
        light: 'github-light',
        dark: 'github-dark'
      },
      keepBackground: false
    }
  ]
  const autolinkPlugin: Pluggable = [
    rehypeAutolinkHeadings,
    {
      behavior: 'append',
      content: {
        type: 'element',
        tagName: 'span',
        properties: {
          className: ['docz-anchor-icon'],
          ariaHidden: 'true'
        },
        children: [{ type: 'text', value: '#' }]
      },
      properties: {
        className: ['docz-anchor'],
        'aria-label': 'Permalink'
      }
    }
  ]

  const remarkPlugins: PluggableList = [
    remarkFrontmatter,
    frontmatterPlugin,
    ...(mdxPlugins?.remarkPlugins ?? [])
  ]

  const rehypePlugins: PluggableList = [
    prettyCodePlugin,
    ...(mdxPlugins?.rehypePlugins ?? []),
    rehypeSlug,
    autolinkPlugin
  ]

  const fsAllow = new Set<string>([cwd, docsDir, runtimeRoot, packageRoot])
  if (themePackageRoot) fsAllow.add(themePackageRoot)
  if (themePath) fsAllow.add(themePath)

  return defineConfig({
    root: runtimeRoot,
    publicDir: false,
    plugins: [
      mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins,
        rehypePlugins
      }),
      react(),
      doczPagesPlugin(docsDir),
      doczPluginsPlugin(cwd, config.plugins)
    ],
    resolve: {
      alias: themePath
        ? {
            '@docz/theme': themePath
          }
        : undefined
    },
    server: {
      fs: {
        allow: Array.from(fsAllow)
      }
    }
  })
}

function resolvePackageRoot(from: string, specifier: string): string | undefined {
  try {
    const require = createRequire(path.join(from, 'package.json'))
    const pkgPath = require.resolve(`${specifier}/package.json`)
    return path.dirname(pkgPath)
  } catch {
    return undefined
  }
}
