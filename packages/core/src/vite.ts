import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import { defineConfig, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkFrontmatter from 'remark-frontmatter'
import remarkMdxFrontmatter from 'remark-mdx-frontmatter'
import rehypeSlug from 'rehype-slug'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import type { DocZConfig } from './types.js'
import { doczPagesPlugin } from './vite/pages.js'

export function createViteConfig(cwd: string, config: DocZConfig): UserConfig {
  const packageRoot = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
  const runtimeRoot = path.join(packageRoot, 'runtime')
  const docsDir = path.resolve(cwd, config.docsDir ?? 'docs')
  const themeId = config.theme ?? '@docz/theme'

  let themePath: string | undefined
  const localTheme = path.join(cwd, 'packages', 'theme', 'src')
  if (themeId === '@docz/theme' && fs.existsSync(localTheme)) {
    themePath = localTheme
  }

  return defineConfig({
    root: runtimeRoot,
    publicDir: false,
    plugins: [
      mdx({
        providerImportSource: '@mdx-js/react',
        remarkPlugins: [
          remarkFrontmatter,
          [remarkMdxFrontmatter, { name: 'frontmatter' }]
        ],
        rehypePlugins: [
          rehypeSlug,
          [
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
        ]
      }),
      react(),
      doczPagesPlugin(docsDir)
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
        allow: [cwd, docsDir]
      }
    }
  })
}
