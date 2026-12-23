import { afterEach, expect, it, vi } from 'vitest'
import {
  BATTLE_SPEED_KEY,
  BATTLE_SPEEDS,
  createBattleSpeed,
} from '../../web/battle-speed.mjs'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

it('starts at the engine speed and follows it', () => {
  const send = vi.fn()
  const battleSpeed = createBattleSpeed(send)
  expect(BATTLE_SPEEDS.map(({ value }) => value)).toEqual([1, 2, 3])
  expect(battleSpeed.current).toEqual({ speed: 2, ready: false })
  expect(battleSpeed.change(3)).toBe(false)
  battleSpeed.observe(undefined)
  expect(battleSpeed.current.ready).toBe(false)
  battleSpeed.observe(1)
  expect(battleSpeed.current).toEqual({ speed: 1, ready: true })
  battleSpeed.observe(7)
  expect(battleSpeed.current.speed).toBe(1)
  expect(send).not.toHaveBeenCalled()
})

it('restores the saved speed once in every new game', () => {
  localStorage.setItem(BATTLE_SPEED_KEY, '3')
  const send = vi.fn()
  const battleSpeed = createBattleSpeed(send)
  battleSpeed.observe(2)
  battleSpeed.observe(2)
  expect(send).toHaveBeenCalledExactlyOnceWith(3)
  expect(battleSpeed.current.speed).toBe(3)
  battleSpeed.observe(3)
  battleSpeed.observe(2)
  expect(battleSpeed.current.speed).toBe(2)
})

it('saves a valid choice and still applies it without storage', () => {
  localStorage.setItem(BATTLE_SPEED_KEY, '9')
  const send = vi.fn()
  const battleSpeed = createBattleSpeed(send)
  battleSpeed.observe(2)
  expect(battleSpeed.change(8)).toBe(false)
  expect(battleSpeed.change(3)).toBe(true)
  expect(localStorage.getItem(BATTLE_SPEED_KEY)).toBe('3')
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is full', 'QuotaExceededError')
  })
  expect(battleSpeed.change(1)).toBe(false)
  expect(send.mock.calls).toEqual([[3], [1]])
  expect(battleSpeed.current.speed).toBe(1)
})

it('keeps the default speed when storage cannot be read', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementationOnce(() => {
    throw new DOMException('Storage is blocked', 'SecurityError')
  })
  expect(createBattleSpeed(vi.fn()).current.speed).toBe(2)
})
