export function firstPanel<State>(
  view: { update: (state: State | { mode: 'map' }) => void },
  root: ParentNode,
  selector: string,
  opened: State,
): Element | null {
  view.update(opened)
  const panel = root.querySelector(selector)
  view.update({ mode: 'map' })

  return panel
}
