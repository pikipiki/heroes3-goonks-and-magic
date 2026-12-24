import { closestTarget } from '../closest-target.mjs'
const choiceKeys = [' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
const dragDistance = 8
function scrollPositions(root) {
  const scroll = []
  for (let node = root.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (/auto|scroll/.test(overflowY) && node.scrollHeight > node.clientHeight)
      scroll.push({
        node,
        top: node.scrollTop,
        left: node.scrollLeft,
        height: node.scrollHeight,
        width: node.scrollWidth,
      })
  }
  return scroll
}
function applyPosition({ node, top, left, height, width }) {
  if (
    !node.isConnected ||
    Math.abs(node.scrollHeight - height) > 1 ||
    Math.abs(node.scrollWidth - width) > 1
  )
    return
  node.scrollTop = top
  node.scrollLeft = left
}
export function createScrollAnchor(root) {
  let snapshot = null
  let generation = 0
  let pointer = null
  function capture() {
    snapshot = { scroll: scrollPositions(root), id: ++generation }
  }
  function cancel() {
    snapshot = null
    generation++
  }
  function move(event) {
    const point = 'touches' in event ? event.touches[0] : event
    if (!pointer || !point) return
    const { x: startX, y: startY } = pointer
    if (
      Math.hypot(point.clientX - startX, point.clientY - startY) > dragDistance
    )
      cancel()
  }
  const passive = { passive: true }
  root.addEventListener(
    'pointerdown',
    ({ clientX, clientY }) => {
      pointer = { x: clientX, y: clientY }
      capture()
    },
    passive,
  )
  root.addEventListener('pointermove', move, passive)
  root.addEventListener('touchmove', move, passive)
  root.addEventListener('wheel', cancel, passive)
  root.addEventListener('keydown', (event) => {
    if (
      closestTarget(event, 'input[type=radio]') &&
      choiceKeys.includes(event.key)
    )
      capture()
  })
  return {
    begin() {
      if (!snapshot) capture()
    },
    restore() {
      const saved = snapshot
      if (!saved) return
      const apply = () => {
        if (!root.isConnected || generation !== saved.id) return
        for (const position of saved.scroll) applyPosition(position)
      }
      apply()
      requestAnimationFrame(() => {
        apply()
        requestAnimationFrame(() => {
          apply()
          if (snapshot === saved) snapshot = null
        })
      })
    },
  }
}
