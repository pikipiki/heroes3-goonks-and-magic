import { describe, expect, it } from 'vitest'
import { requireNativeElement } from '../../src/providers/material/native-element.mjs'
import {
  findModalAncestor,
  getContainerTransition,
} from '../../src/providers/material/native-dialog-slots.mjs'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'

describe('native material boundary', () => {
  it('rejects a factory whose host element did not mount', () => {
    function readMissingHost(): void {
      requireNativeElement(null)
    }

    expect(readMissingHost).toThrow('Material element did not mount')
  })

  it('handles the absence of an event target, transition properties, or mount', () => {
    const unrelated = new EventTarget()
    const transition = getContainerTransition()

    expect(findModalAncestor(unrelated)).toBeUndefined()
    expect(transition).toEqual([])
    expect(
      getContainerTransition({ opacity: 0, visibility: 'visible' }),
    ).toEqual([
      ['opacity', '0'],
      ['visibility', 'visible'],
    ])
    expect(() => disposeMaterialRoot(null)).not.toThrow()
  })
})
