export function firstPanel(view, root, selector, opened) {
  view.update(opened)
  const panel = root.querySelector(selector)
  view.update({ mode: 'map' })
  return panel
}
