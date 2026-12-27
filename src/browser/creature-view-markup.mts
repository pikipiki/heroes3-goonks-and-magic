const rendered = new WeakMap<Element, string>()

export function renderOnce<Props>(
  node: Element | null,
  props: Props,
  display: (host: Element, props: Props) => void,
): void {
  if (!node) {
    return
  }

  const signature = JSON.stringify(props)
  if (rendered.get(node) === signature) {
    return
  }

  display(node, props)
  rendered.set(node, signature)
}
