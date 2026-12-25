import { closestTarget } from '../closest-target.mjs'

export interface ScrollAnchor {
  readonly begin: () => void
  readonly restore: () => void
}

interface ScrollPosition {
  readonly node: Element
  readonly top: number
  readonly left: number
  readonly height: number
  readonly width: number
}

interface Snapshot {
  readonly scroll: readonly ScrollPosition[]
  readonly id: number
}

const choiceKeys = [' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']
const dragDistance = 8

function scrollPositions(root: Element): ScrollPosition[] {
  const scroll: ScrollPosition[] = []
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

function applyPosition({ node, top, left, height, width }: ScrollPosition) {
  if (
    !node.isConnected ||
    Math.abs(node.scrollHeight - height) > 1 ||
    Math.abs(node.scrollWidth - width) > 1
  )
    return

  node.scrollTop = top
  node.scrollLeft = left
}

export function createScrollAnchor(root: HTMLElement): ScrollAnchor {
  let snapshot: Snapshot | null = null
  let generation = 0
  let pointer: { readonly x: number; readonly y: number } | null = null

  function capture() {
    snapshot = { scroll: scrollPositions(root), id: ++generation }
  }

  function cancel() {
    snapshot = null
    generation++
  }

  function move(event: PointerEvent | TouchEvent) {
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
