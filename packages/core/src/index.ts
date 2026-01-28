import type { DocZConfig } from './types.js'

export type { DocZConfig }

export function defineConfig<T extends DocZConfig>(config: T): T {
  return config
}
