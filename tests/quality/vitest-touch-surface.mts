let pressed: Element | null = null

document.addEventListener(
  'pointerdown',
  ({ target }) => {
    if (!(target instanceof Element)) {
      throw new Error('Expected an element for the touch pointer target')
    }

    pressed = target
  },
  true,
)
Document.prototype.elementFromPoint = (): Element | null =>
  pressed?.isConnected ? pressed : null
