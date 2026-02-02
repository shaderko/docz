import type React from 'react'
import type { UIComponents } from '@docz/ui'
import type { PluggableList } from 'unified'
import type { DocZConfig } from './types.js'

export type PluginConfig = Record<string, unknown>

export type ComponentMap = Record<string, React.ComponentType<any>>

export type MdxPlugins = {
  remarkPlugins?: PluggableList
  rehypePlugins?: PluggableList
}

export type InitContext = {
  config: DocZConfig
  ui: UIComponents
  addUI: (components: Partial<UIComponents>) => void
  addComponents: (components: ComponentMap) => void
  addRemarkPlugins: (plugins: PluggableList) => void
  addRehypePlugins: (plugins: PluggableList) => void
}

export type DocZPlugin<T extends PluginConfig = PluginConfig> = {
  name: string
  version?: string
  config?: T
  ui?: Partial<UIComponents>
  components?: ComponentMap
  mdxPlugins?: MdxPlugins
  extends?: string[]
  onInit?: (ctx: InitContext) => void | Promise<void>
}

export function createPlugin<T extends PluginConfig>(plugin: DocZPlugin<T>): DocZPlugin<T> {
  return plugin
}
