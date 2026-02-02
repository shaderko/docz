import type { DocZPlugin } from './plugin.js'

export interface DocZConfig {
  title?: string
  description?: string
  docsDir?: string
  theme?: string
  plugins?: Array<DocZPlugin | string>
}
