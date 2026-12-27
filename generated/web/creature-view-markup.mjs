const rendered = new WeakMap()
export function renderOnce(node, props, display) {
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
