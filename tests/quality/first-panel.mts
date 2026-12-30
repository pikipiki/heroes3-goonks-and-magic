export function firstPanel<State>(
  view: { update: (state: State | { mode: 'map' }) => void },
  root: ParentNode,
  selector: string,
  opened: State,
): HTMLElement {
  view.update(opened)
  const panel = root.querySelector(selector)
  view.update({ mode: 'map' })

  if (!(panel instanceof HTMLElement)) {
    throw new Error('Missing fixture panel: ' + selector)
  }

  return panel
}
