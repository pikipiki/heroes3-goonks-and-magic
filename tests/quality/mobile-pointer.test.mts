import { expect, it, vi } from 'vitest'

const { createMobilePointer } = await vi.importActual<
  typeof import('../../src/browser/mobile-pointer.mjs')
>('../../web/mobile-pointer.mjs')

it('expires only the held popup and closes the previous popup before opening another', () => {
  const first = { x: 30, y: 40 }
  const second = { x: 50, y: 60 }
  const send = vi.fn()
  const clock = vi.fn(() => 0)
  const pointer = createMobilePointer({ clock, send })
  const openPopup = 2
  const closePopup = 3
  const holdDuration = 1700

  pointer.expire()
  pointer.send(first)
  pointer.hold(first)
  clock.mockReturnValue(holdDuration - 1)
  pointer.expire()

  expect(send.mock.calls).toEqual([
    [first, 0],
    [first, openPopup],
  ])

  pointer.send(second, openPopup)
  clock.mockReturnValue(holdDuration)
  pointer.expire()

  expect(send.mock.calls.slice(2)).toEqual([
    [first, closePopup],
    [second, openPopup],
  ])

  pointer.hold(first)
  clock.mockReturnValue(holdDuration * 2)
  pointer.expire()
  pointer.expire()

  expect(send.mock.calls.slice(4)).toEqual([
    [second, closePopup],
    [first, openPopup],
    [first, closePopup],
  ])
})
