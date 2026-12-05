import { it, expect, vi, afterEach } from 'vitest'
import { createTroopDeployment } from '../../web/troop-deployment.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const defaultLanguage = localeSession.language

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
  installScreenComponents().dispose()
  localeSession.language = defaultLanguage
  document.body.innerHTML = ''
})

function sampleDeployState(overrides = {}) {
  return {
    mode: 'hero',
    turn: true,
    troopDeployment: {
      heroId: 10,
      revision: 1,
      troops: [
        { slot: 0, name: 'Pikeman', count: 5, maximum: 4 },
        { slot: 1, name: 'Archer', count: 1, maximum: 0 },
        { slot: 2, name: 'Griffin', count: 3, maximum: 2 },
      ],
      targets: [
        { direction: 0, x: 4, y: 5, available: true },
        { direction: 1, x: 5, y: 5, available: false },
      ],
      ...overrides,
    },
  }
}

it('manages troop deployment selection, quantity inputs, confirm, timeout and closure', () => {
  vi.useFakeTimers()
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const deployment = createTroopDeployment({
    root,
    command: (...args) => commands.push(args),
  })
  deployment.show(0)
  expect(deployment.paint()).toBe(false)
  expect(root.querySelector('.troop-deployment-page')).toBeNull()

  deployment.update(sampleDeployState())
  deployment.show(9)
  expect(deployment.paint()).toBe(true)
  const panel = root.querySelector('.troop-deployment-page')

  localeSession.language = 'fr'
  deployment.update(sampleDeployState())
  const countInput = panel.querySelector('[data-deploy-count]')
  countInput.focus()
  countInput.value = '3'
  countInput.dispatchEvent(new Event('input', { bubbles: true }))
  countInput.value = '99'
  countInput.dispatchEvent(new Event('input', { bubbles: true }))
  countInput.dispatchEvent(new Event('change', { bubbles: true }))
  expect(countInput.value).toBe('3')

  countInput.blur()
  panel.querySelector('[data-deploy-delta="1"]').click()
  panel.querySelector('[data-deploy-max]').click()
  panel.querySelector('[data-deploy-direction="0"]').click()
  panel.querySelector('[data-deploy-return]').checked = true
  panel.querySelector('[data-deploy-confirm]').click()
  expect(commands).toEqual([[110, 10, 0, 4, 0, 1]])

  panel
    .querySelector('[data-deploy-count]')
    .dispatchEvent(new Event('input', { bubbles: true }))
  panel
    .querySelector('[data-deploy-troop]')
    .dispatchEvent(new Event('change', { bubbles: true }))
  panel.querySelector('[data-deploy-back]').click()
  deployment.update(sampleDeployState({ revision: 1 }))

  vi.advanceTimersByTime(5000)
  expect(panel.querySelector('[data-deploy-summary]').textContent).toContain(
    'Dépôt non confirmé',
  )

  panel.querySelector('[data-deploy-return]').checked = false
  panel.querySelector('[data-deploy-confirm]').click()
  deployment.update(sampleDeployState({ revision: 2 }))
  expect(panel.isConnected).toBe(false)
  expect(deployment.paint()).toBe(false)
})

it('handles troop deployment edge cases, invalid confirms and hero switching', () => {
  localeSession.language = 'en'
  const root = document.createElement('div')
  document.body.append(root)
  const commands = []
  const deployment = createTroopDeployment({
    root,
    command: (...args) => commands.push(args),
  })
  const opener = document.createElement('button')
  root.append(opener)
  opener.focus()
  deployment.update(sampleDeployState())
  deployment.show(2)
  const panel = root.querySelector('.troop-deployment-page')
  const select = panel.querySelector('[data-deploy-troop]')
  select.value = '1'
  select.dispatchEvent(new Event('change', { bubbles: true }))
  expect(panel.querySelector('[data-deploy-summary]').textContent).toContain(
    'cannot be left here',
  )

  const confirmBtn = panel.querySelector('[data-deploy-confirm]')
  confirmBtn.disabled = false
  confirmBtn.click()
  panel.querySelector('h2').click()
  panel.dispatchEvent(new Event('input', { bubbles: true }))
  expect(commands).toEqual([])

  panel.querySelector('[data-deploy-back]').focus()
  panel.querySelector('[data-deploy-back]').click()
  expect(panel.isConnected).toBe(false)
  expect(document.activeElement).toBe(opener)

  deployment.show(0)
  expect(root.querySelectorAll('.troop-deployment-page')).toHaveLength(1)
  opener.remove()
  deployment.update(sampleDeployState({ troops: [] }))
  expect(panel.isConnected).toBe(false)

  deployment.update(sampleDeployState())
  deployment.show(0)
  deployment.update(sampleDeployState({ heroId: 99 }))
  expect(panel.isConnected).toBe(false)

  deployment.update({ mode: 'map', turn: true })
  expect(panel.isConnected).toBe(false)
})

it('keeps a second deployment pending for its own deadline after synchronous native acceptance', () => {
  vi.useFakeTimers()
  localeSession.language = 'en'
  const root = document.createElement('div')
  document.body.append(root)
  let state = sampleDeployState()
  const command = vi.fn().mockImplementationOnce(() => {
    state = sampleDeployState({ revision: 2 })
    deployment.update(state)
  })
  const deployment = createTroopDeployment({ root, command })
  deployment.update(state)

  const confirmDeployment = () => {
    deployment.show(0)
    const panel = root.querySelector('.troop-deployment-page')
    panel.querySelector('[data-deploy-direction="0"]').click()
    panel.querySelector('[data-deploy-confirm]').click()
    return panel
  }
  const firstPanel = confirmDeployment()
  expect(firstPanel.isConnected).toBe(false)
  vi.advanceTimersByTime(2000)

  const secondPanel = confirmDeployment()
  const summary = secondPanel.querySelector('[data-deploy-summary]')
  vi.advanceTimersByTime(3000)
  expect(summary.textContent).toBe('Waiting for the game…')
  expect(secondPanel.querySelector('[data-deploy-confirm]').disabled).toBe(true)
  vi.advanceTimersByTime(2000)
  expect(summary.textContent).toContain('Deployment not confirmed')
  expect(command.mock.calls).toEqual([
    [110, 10, 0, 1, 0, 0],
    [110, 10, 0, 1, 0, 0],
  ])
})
