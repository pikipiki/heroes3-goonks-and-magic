import { afterEach, expect, it, vi } from 'vitest'

const decodes = vi.hoisted(() => {
  const failures = []
  HTMLImageElement.prototype.decode = function decode() {
    const failure = Promise.reject(new Error('decode'))
    failures.push(failure)
    return failure
  }
  return failures
})
import { createTroopActions } from '../../web/troop-actions.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

afterEach(() => {
  vi.useRealTimers()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const state = (turn = true) => ({
  mode: 'hero',
  turn,
  armies: [
    {
      id: 4,
      slots: [
        { id: 1, name: 'Pikeman', count: 5 },
        { id: 2, count: 3 },
      ],
    },
  ],
})

it('ignores troop icons that fail to decode', async () => {
  expect(decodes).toHaveLength(2)
  await expect(Promise.allSettled(decodes)).resolves.toHaveLength(2)
})

it('keeps an unchanged panel, ignores stray clicks and closes on turn end', () => {
  const root = document.createElement('div')
  const opener = document.createElement('button')
  document.body.append(root, opener)
  opener.focus()
  const command = vi.fn()
  const actions = createTroopActions({ root, command, onLeave: vi.fn() })
  actions.close()
  expect(root.querySelector('.troop-actions-page')).toBeNull()
  actions.update(state())
  actions.show(4, 1)
  const panel = root.querySelector('.troop-actions-page')
  const unit = panel.querySelector('.troop-action-unit')
  expect(unit.textContent).toContain('× 3')
  actions.show(4, 1)
  expect(root.querySelectorAll('.troop-actions-page')).toHaveLength(1)
  actions.update(state())
  expect(panel.querySelector('.troop-action-unit')).toBe(unit)
  unit.click()
  expect(command).not.toHaveBeenCalled()
  opener.remove()
  actions.update(state(false))
  expect(panel.isConnected).toBe(false)
})

it('ends dismissal on a synchronous engine receipt before opening the next confirmation', () => {
  vi.useFakeTimers()
  const root = document.createElement('div')
  document.body.append(root)
  let latest = state()
  const command = vi.fn().mockImplementationOnce(() => {
    latest = {
      ...latest,
      armies: [{ id: 4, slots: [null, latest.armies[0].slots[1]] }],
    }
    actions.update(latest)
  })
  const actions = createTroopActions({ root, command, onLeave: vi.fn() })
  actions.update(latest)

  const confirmDismissal = (slot) => {
    actions.show(4, slot)
    const panel = root.querySelector('.troop-actions-page')
    panel.querySelector('[data-troop-action=dismiss]').click()
    panel.querySelector('[data-troop-action=confirm]').click()
    return panel
  }
  const firstPanel = confirmDismissal(0)
  expect(firstPanel.isConnected).toBe(false)
  expect(command).toHaveBeenCalledExactlyOnceWith(113, 4, 0, 1, 5)

  vi.advanceTimersByTime(2000)
  const panel = confirmDismissal(1)
  vi.advanceTimersByTime(3000)
  expect(panel.querySelector('[role=status]').textContent).toBe(
    'Waiting for the game…',
  )
  expect(panel.querySelector('[data-troop-action=confirm]').disabled).toBe(true)
  vi.advanceTimersByTime(2000)
  expect(panel.querySelector('[role=status]').textContent).toContain(
    'Dismissal not confirmed',
  )
  expect(command.mock.calls).toEqual([
    [113, 4, 0, 1, 5],
    [113, 4, 1, 2, 3],
  ])
  actions.close()
})
