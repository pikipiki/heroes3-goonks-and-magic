const LEAN_PER_PIXEL = 0.01
const CLICK_REACH = 10
export function followDrag(host, push, signal) {
  let travelled = 0
  function start() {
    travelled = 0
  }
  function move(event) {
    if (event.buttons === 1) {
      const across = event.movementX
      const down = event.movementY
      travelled += Math.abs(across) + Math.abs(down)
      push({ x: -across * LEAN_PER_PIXEL, y: down * LEAN_PER_PIXEL })
    }
  }
  function ignoreDragClick(event) {
    if (travelled > CLICK_REACH) {
      event.stopPropagation()
      travelled = 0
    }
  }
  host.addEventListener('pointerdown', start, { capture: true, signal })
  host.addEventListener('pointermove', move, { signal })
  host.addEventListener('click', ignoreDragClick, { capture: true, signal })
}
