import { renderMarkup as materialMarkup } from './mui-runtime.mjs'
import { prepareNativeRender, recordNativeRender } from './render-lifecycle.mjs'
export { restoreMovedActions } from './render-lifecycle.mjs'

export function renderMarkup(root, markup, options) {
  prepareNativeRender(root)
  materialMarkup(root, markup, options)
  recordNativeRender(root)
}
