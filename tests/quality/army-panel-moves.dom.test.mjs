import { userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { renderArmyPanel } from '../../web/army-panel.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { mountArmy } from './army-panel-fixtures.mjs'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const splitBox = (view) => within(view.panel).queryByRole('checkbox')

const amountBox = (view) =>
  within(view.panel).getByRole('spinbutton', {
    name: 'Number of creatures to split',
  })

const enterAmount = async (view, amount) => {
  await userEvent.clear(amountBox(view))
  await userEvent.type(amountBox(view), amount)
}

it('selects a troop, toggles it off and moves it to another slot', async () => {
  const view = mountArmy(renderArmyPanel, { onInfo: undefined })

  expect(view.status()).toBe('Choose a unit, then choose its destination.')

  await userEvent.click(view.slot(1, 1))

  expect(view.status()).toBe('Choose a unit, then choose its destination.')

  await userEvent.click(view.slot(1, 0))

  expect(view.status()).toBe('Pikemen × 12 · Choose the destination.')
  expect(view.slot(1, 0).getAttribute('aria-pressed')).toBe('true')
  expect(splitBox(view).disabled).toBe(false)
  expect(amountBox(view).value).toBe('6')

  await userEvent.click(view.slot(1, 0))

  expect(view.slot(1, 0).getAttribute('aria-pressed')).toBe('false')

  await userEvent.click(view.slot(1, 0))
  await userEvent.click(view.slot(2, 3))

  expect(view.onMove).toHaveBeenCalledWith({
    fromArmy: 1,
    fromSlot: 0,
    toArmy: 2,
    toSlot: 3,
    amount: 0,
  })
  expect(view.status()).toBe('Moving…')

  await userEvent.click(view.slot(2, 0))

  expect(view.onMove).toHaveBeenCalledOnce()
})

it('splits only into an empty slot with a valid amount', async () => {
  const archers = mountArmy(renderArmyPanel)

  await userEvent.click(archers.slot(1, 2))

  expect(splitBox(archers).disabled).toBe(true)

  await userEvent.click(archers.slot(1, 2))

  expect(archers.onInfo).toHaveBeenCalledWith(1, 2)

  archers.body.remove()

  const view = mountArmy(renderArmyPanel)

  await userEvent.click(view.slot(1, 0))
  await userEvent.click(splitBox(view))

  expect(splitBox(view).checked).toBe(true)
  expect(amountBox(view).disabled).toBe(false)

  await userEvent.click(view.slot(2, 0))

  expect(view.onMessage).toHaveBeenLastCalledWith(
    'Choose an empty slot to split.',
  )

  await enterAmount(view, '12')
  await userEvent.click(view.slot(1, 1))

  expect(view.onMessage).toHaveBeenLastCalledWith(
    'Choose an amount between 1 and 11.',
  )

  await enterAmount(view, '2.5')
  await userEvent.click(view.slot(1, 1))
  await enterAmount(view, '0')
  await userEvent.click(view.slot(1, 1))

  expect(view.onMessage).toHaveBeenCalledTimes(4)

  await enterAmount(view, '4')
  await userEvent.click(view.slot(1, 1))

  expect(view.onMove).toHaveBeenCalledWith({
    fromArmy: 1,
    fromSlot: 0,
    toArmy: 1,
    toSlot: 1,
    amount: 4,
  })
})

it('keeps the split amount editable until Enter confirms it', async () => {
  const view = mountArmy(renderArmyPanel)

  await userEvent.click(view.slot(1, 0))
  await userEvent.click(splitBox(view))

  const amount = amountBox(view)

  await userEvent.click(amount)
  await userEvent.keyboard('{Backspace}4')

  expect(document.activeElement).toBe(amount)

  await userEvent.keyboard('{Enter}')

  expect(document.activeElement).not.toBe(amount)
  expect(amount.value).toBe('4')
  expect(view.onMove).not.toHaveBeenCalled()
})

it('opens details and management from the More menu, in French', async () => {
  localeSession.language = 'fr'

  const view = mountArmy(renderArmyPanel)
  const more = within(view.panel).getByRole('button', { name: 'Plus' })

  expect(more.disabled).toBe(true)

  await userEvent.click(view.slot(1, 0))

  expect(more.disabled).toBe(false)
  expect(view.status()).toBe('Pikemen × 12 · Choisis la destination.')

  await userEvent.click(more)

  const details = within(view.panel).getByRole('menuitem', { name: 'Fiche' })
  const manage = within(view.panel).getByRole('menuitem', { name: 'Gérer' })

  await userEvent.click(details)

  expect(view.onInfo).toHaveBeenCalledWith(1, 0)

  await userEvent.click(manage)

  expect(view.onManage).toHaveBeenCalledWith(1, 0)

  await userEvent.click(view.slot(2, 1))

  expect(view.status()).toBe('Déplacement en cours…')

  await userEvent.click(details)
  await userEvent.click(manage)

  expect(view.onInfo).toHaveBeenCalledOnce()
  expect(view.onManage).toHaveBeenCalledOnce()
})

it('omits controls with no command handler', async () => {
  const view = mountArmy(renderArmyPanel, {
    onManage: undefined,
    onInfo: undefined,
  })

  const commands = () =>
    within(view.panel)
      .getAllByRole('button')
      .map((button) => button.textContent)
      .filter((label) => /^(?:More|Details|Manage)$/u.test(label))

  expect(commands()).toEqual([])

  await userEvent.click(view.slot(1, 0))

  expect(commands()).toEqual([])
})

it('shows a read-only roster outside the player turn', async () => {
  const view = mountArmy(renderArmyPanel, {
    readOnly: true,
    onManage: undefined,
  })

  expect(view.status()).toBe('Available on your turn')
  expect(splitBox(view)).toBeNull()

  await userEvent.click(view.slot(1, 0))

  expect(view.status()).toBe('Pikemen × 12')

  await userEvent.click(view.slot(2, 0))

  expect(view.status()).toBe('Pikemen × 3')

  await userEvent.click(view.slot(2, 4))

  expect(view.onMove).not.toHaveBeenCalled()

  localeSession.language = 'fr'

  const french = mountArmy(renderArmyPanel, { readOnly: true })

  expect(french.status()).toBe('Disponible à ton tour')
})
