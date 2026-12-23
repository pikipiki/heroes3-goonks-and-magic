let pressed = null

document.addEventListener(
  'pointerdown',
  ({ target }) => {
    pressed = target
  },
  true,
)
Document.prototype.elementFromPoint = () =>
  pressed?.isConnected ? pressed : null
