import { renderMarkup } from './ui/material-components.mjs'

const rendered = new WeakMap<Element, string>()

export function renderOnce(node: Element | null, markup: string): void {
  if (!node || rendered.get(node) === markup) return

  rendered.set(node, markup)
  renderMarkup(node, markup)
}
