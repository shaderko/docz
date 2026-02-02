import { createPlugin } from '@docz/core'
import type { Plugin } from 'unified'

const remarkMarker: Plugin = () => () => undefined

export default createPlugin({
  name: 'base-plugin',
  mdxPlugins: {
    remarkPlugins: [remarkMarker]
  }
})
