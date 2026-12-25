import { renderMarkup } from './ui/material-components.mjs'
const rendered = new WeakMap()
export function renderOnce(node, markup) {
  if (!node || rendered.get(node) === markup) return
  rendered.set(node, markup)
  renderMarkup(node, markup)
}
