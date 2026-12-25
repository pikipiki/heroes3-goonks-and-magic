import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createHallList } from '../../generated/web/recruitment-hall-list.mjs'

const ROW_HEIGHT = 200
const ROW_GAP = 8
const SMALL_SPACE = 6
const SHORT_LIST = 300
const TALL_LIST = 600

const settle = vi.fn()

let resizeList: () => void = settle

function sizeList(list: HTMLElement, height: number): void {
  Object.defineProperty(list, 'clientHeight', {
    configurable: true,
    value: height,
  })
}

function openList(height: number, rows: number): HTMLElement {
  const list = document.createElement('div')

  list.style.rowGap = `${ROW_GAP}px`
  list.style.padding = '0px'
  sizeList(list, height)

  for (let position = 0; position < rows; position++) {
    const family = document.createElement('section')

    vi.spyOn(family, 'getBoundingClientRect').mockImplementation(
      () =>
        new DOMRect(
          0,
          0,
          0,
          parseFloat(list.style.getPropertyValue('--hall-row-height')) ||
            ROW_HEIGHT,
        ),
    )
    list.append(family)
  }

  document.body.replaceChildren(list)

  return list
}

beforeEach(() => {
  settle.mockClear()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn()

      disconnect = vi.fn()

      constructor(callback: () => void) {
        resizeList = callback
      }
    },
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('keeps the same tier in view when the rows change height', () => {
  const list = openList(SHORT_LIST, 3)

  const hall = createHallList(settle)

  hall.attach(list)
  hall.resize()
  list.scrollTop = SHORT_LIST + ROW_GAP
  sizeList(list, TALL_LIST)
  resizeList()

  expect(list.scrollTop).toBe(TALL_LIST + ROW_GAP)
  expect(settle).toHaveBeenCalledOnce()
})

it('leaves an area without height and an empty hall alone', () => {
  const hidden = openList(SMALL_SPACE, 1)

  const closedHall = createHallList(settle)

  closedHall.attach(hidden)
  closedHall.resize()

  expect(hidden.style.getPropertyValue('--hall-row-height')).toBe('')

  const empty = openList(SHORT_LIST, 0)
  const hall = createHallList(settle)
  const detach = hall.attach(empty)

  empty.scrollTop = ROW_HEIGHT
  hall.remember()
  hall.restore()

  expect(empty.scrollTop).toBe(ROW_HEIGHT)

  detach()
  hall.remember()
  hall.resize()
  hall.restore()

  expect(empty.scrollTop).toBe(ROW_HEIGHT)
})
