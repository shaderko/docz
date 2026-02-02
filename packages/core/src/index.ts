import type { DocZConfig } from './types.js'
import type { DocZPlugin, InitContext, PluginConfig, ComponentMap, MdxPlugins } from './plugin.js'

export type { DocZConfig }
export type { DocZPlugin, InitContext, PluginConfig, ComponentMap, MdxPlugins }
export { createPlugin } from './plugin.js'

export function defineConfig<T extends DocZConfig>(config: T): T {
  return config
}
