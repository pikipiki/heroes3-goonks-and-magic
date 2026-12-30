import { describe, expect, it } from 'vitest'
import {
  canCloseTavern,
  nativeCloseTarget,
  nativeDialogTarget,
} from '../../web/native-dialog.mjs'

const layout = { x: 0, y: 0, dx: 0, dy: 0, scale: 1 }
const icon = { x: 60, y: 40, w: 12, h: 10 }
const tavern = { mode: 'dialog', dialogKind: 'tavern', dialogCloseRect: icon }

describe('Tavern close target', () => {
  it.each([
    undefined,
    { mode: 'town' },
    { mode: 'dialog', dialogKind: 'confirmation' },
  ])('does not use a stale or absent tavern state (%j)', (state) => {
    expect(canCloseTavern(state)).toBe(false)
    expect(nativeCloseTarget(state, layout, 200, 150)).toBeNull()
  })

  it('maps the original icon to a centered touch target at the current scale', () => {
    const view = { x: 10, y: 20, dx: 5, dy: 7, scale: 2 }

    expect(canCloseTavern(tavern)).toBe(true)
    expect(nativeCloseTarget(tavern, view, 200, 150)).toEqual({
      x: 95,
      y: 35,
      w: 44,
      h: 44,
    })
  })

  it.each([undefined, { ...icon, w: 0 }, { ...icon, h: -1 }])(
    'rejects unavailable or invalid native geometry (%j)',
    (rect) => {
      expect(nativeDialogTarget(rect, layout, 200, 150)).toBeNull()
    },
  )

  it('waits for the layout before positioning the target', () => {
    expect(nativeCloseTarget(tavern, null, 200, 150)).toBeNull()
  })

  it.each([
    [-20, 40],
    [200, 40],
    [60, -20],
    [60, 150],
  ])('omits icon centers beyond an edge (%i, %i)', (x, y) => {
    expect(nativeDialogTarget({ ...icon, x, y }, layout, 200, 150)).toBeNull()
  })

  it('keeps the target inside the viewport at both corners', () => {
    expect(
      nativeDialogTarget({ x: -6, y: -5, w: 12, h: 10 }, layout, 200, 150),
    ).toEqual({ x: 0, y: 0, w: 44, h: 44 })
    expect(
      nativeDialogTarget({ x: 194, y: 145, w: 12, h: 10 }, layout, 200, 150),
    ).toEqual({ x: 156, y: 106, w: 44, h: 44 })
  })

  it('preserves a larger icon and fits a target into a very small viewport', () => {
    expect(
      nativeDialogTarget({ x: 50, y: 40, w: 70, h: 60 }, layout, 200, 150),
    ).toEqual({ x: 50, y: 40, w: 70, h: 60 })
    expect(
      nativeDialogTarget({ x: 0, y: 0, w: 12, h: 10 }, layout, 30, 20),
    ).toEqual({ x: 0, y: 0, w: 30, h: 20 })
  })
})
