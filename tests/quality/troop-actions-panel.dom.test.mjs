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
  document.body.append(root)
  const command = vi.fn()
  const actions = createTroopActions({ root, command, onLeave: vi.fn() })
  actions.close()
  actions.update(state())
  actions.show(4, 1)
  const panel = root.querySelector('.troop-actions-page')
  const unit = panel.querySelector('.troop-action-unit')
  expect(unit.textContent).toContain('× 3')
  actions.update(state())
  expect(panel.querySelector('.troop-action-unit')).toBe(unit)
  unit.click()
  expect(command).not.toHaveBeenCalled()
  actions.update(state(false))
  expect(panel.hidden).toBe(true)
})
