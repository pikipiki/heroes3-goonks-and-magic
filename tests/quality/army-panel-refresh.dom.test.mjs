import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { renderArmyPanel } from '../../web/army-panel.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { armies, mountArmy, unit } from './army-panel-fixtures.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const transferButton = (view, name) =>
  within(within(view.panel).getByRole('region', { name })).getByRole('button', {
    name: /^(?:Transfer all: |Tout transférer : |No visiting hero$|Aucun héros en visite$)/u,
  })

const upgradeButtons = (panel) =>
  within(panel).getAllByRole('button', { name: /Upgrade all|Tout améliorer/u })

const slotTexts = (slot) => [...slot.children].map((child) => child.textContent)

const { user } = playerControls(document.body)

it('transfers whole armies and stays locked until the armies are refreshed', async () => {
  const view = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  const toHero = transferButton(view, 'Hero "Orrin"')

  expect(toHero.textContent).toBe('All to Hero "Orrin"')
  expect(toHero.getAttribute('aria-label')).toBe(
    'Transfer all: Garrison → Hero "Orrin"',
  )
  expect(upgradeButtons(view.panel)).toHaveLength(2)

  await user.click(toHero)

  expect(view.onTransferAll).toHaveBeenCalledWith(1, 2)
  expect(toHero.getAttribute('aria-busy')).toBe('true')
  expect(view.status()).toBe('Transferring and merging…')

  await user.click(toHero)
  await user.click(view.slot(1, 0))
  await user.click(upgradeButtons(view.panel)[0])

  expect(view.onTransferAll).toHaveBeenCalledOnce()
  expect(view.onUpgradeAll).not.toHaveBeenCalled()
  expect(view.panel.refreshArmies(armies())).toBe(true)
  expect(toHero.hasAttribute('aria-busy')).toBe(false)

  await user.click(upgradeButtons(view.panel)[0])

  expect(view.onUpgradeAll).toHaveBeenCalledWith(1)

  await user.click(transferButton(view, 'Garrison'))

  const next = armies()

  next[1].slots = [unit(10, 'Pikemen', 3), unit(12, 'Griffins', 2)]

  expect(view.panel.refreshArmies(next)).toBe(true)
  expect(transferButton(view, 'Garrison').hasAttribute('aria-busy')).toBe(false)
})

it('explains a refused split in French', async () => {
  localeSession.language = 'fr'

  const view = mountArmy(renderArmyPanel)

  await user.click(view.slot(1, 0))
  await user.click(within(view.panel).getByRole('checkbox'))
  await user.click(view.slot(2, 0))

  expect(view.onMessage).toHaveBeenLastCalledWith(
    'Choisis un emplacement libre pour scinder.',
  )

  await user.clear(within(view.panel).getByRole('spinbutton'))
  await user.click(view.slot(1, 1))

  expect(view.onMessage).toHaveBeenLastCalledWith(
    'Choisis une quantité entre 1 et 11.',
  )
})

it('ignores a whole army transfer while a troop is moving', async () => {
  const view = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })

  await user.click(view.slot(1, 0))
  await user.click(view.slot(2, 1))

  const toHero = transferButton(view, 'Hero "Orrin"')

  expect(toHero.disabled).toBe(false)

  await user.click(toHero)

  expect(view.onMove).toHaveBeenCalledOnce()
  expect(view.onTransferAll).not.toHaveBeenCalled()
  expect(view.status()).toBe('Moving…')
})

it('explains the missing visitor and disables impossible transfers, in French', async () => {
  localeSession.language = 'fr'

  const lonely = [{ id: 1, name: 'Garnison', slots: [] }]
  const view = mountArmy(renderArmyPanel, {
    armies: lonely,
    showVisitorPlaceholder: true,
  })
  const transfer = transferButton(view, 'Garnison')

  expect(transfer.textContent).toBe('Transférer vers le héros')
  expect(transfer.getAttribute('aria-label')).toBe('Aucun héros en visite')
  expect(transfer.disabled).toBe(true)
  expect(screen.getByRole('heading', { name: 'Héros en visite' })).toBeTruthy()
  expect(upgradeButtons(view.panel)[0].disabled).toBe(true)
  expect(view.panel.dataset.armyCount).toBe('2')
  expect(view.slot(1, 0).getAttribute('aria-label')).toBe(
    'Garnison, emplacement 1 : libre',
  )
  expect(within(view.slot(1, 0)).getByText('Libre')).toBeTruthy()

  transfer.disabled = false
  await user.click(transfer)

  expect(view.onTransferAll).not.toHaveBeenCalled()

  const named = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })

  expect(transferButton(named, 'Garrison').textContent).toBe(
    'Tout vers Garrison',
  )
  expect(named.slot(1, 0).getAttribute('aria-label')).toBe(
    'Garrison, emplacement 1 : Pikemen, 12 créatures',
  )
})

it('refreshes slots in place and rejects a different roster shape', async () => {
  const view = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })

  await user.click(view.slot(1, 0))

  const art = within(view.slot(1, 0)).getByText('12').parentElement

  expect(view.panel.refreshArmies(armies().slice(0, 1))).toBe(false)
  expect(view.panel.refreshArmies([armies()[1], armies()[0]])).toBe(false)

  const next = armies()

  next[0].slots = [unit(10, 'Pikemen', 9), unit(13, 'Monks', 2), null]
  next[1].slots = []

  expect(view.panel.refreshArmies(next)).toBe(true)
  expect(within(view.slot(1, 0)).getByText('9').parentElement).toBe(art)
  expect(within(view.slot(1, 1)).getByText('Monks')).toBeTruthy()
  expect(within(view.slot(1, 1)).getByRole('img').alt).toBe('Monks')
  expect(view.slot(1, 2).hasAttribute('data-empty')).toBe(true)
  expect(slotTexts(view.slot(1, 2))).toEqual(['＋', 'Empty'])
  expect(within(view.slot(2, 0)).getByText('Empty')).toBeTruthy()
  expect(view.slot(1, 0).getAttribute('aria-pressed')).toBe('false')
  expect(transferButton(view, 'Garrison').disabled).toBe(true)
  expect(upgradeButtons(view.panel)[1].disabled).toBe(true)
  expect(view.panel.refreshArmies(next)).toBe(true)

  within(view.slot(1, 1)).getByText('2').remove()
  within(view.slot(1, 1)).getByText('Monks').remove()
  next[0].slots[1] = unit(13, 'Monks', 3)

  expect(view.panel.refreshArmies(next)).toBe(true)

  within(view.slot(1, 1)).getByRole('img').parentElement.remove()
  next[0].slots[1] = unit(14, 'Zealots', 1)

  expect(view.panel.refreshArmies(next)).toBe(true)

  const nextFew = [next[0], { ...next[1], slots: undefined }]

  expect(view.panel.refreshArmies(nextFew)).toBe(true)
  expect(view.panel.refreshArmies()).toBe(false)
})

it('reenables transfer controls when the roster has been translated', async () => {
  const view = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  const garrison = screen.getByRole('region', { name: 'Garrison' })
  const toGarrison = transferButton(view, 'Garrison')
  const toHero = transferButton(view, 'Hero "Orrin"')

  garrison.setAttribute('aria-label', 'Garnison')

  await user.click(toHero)

  expect(toGarrison.disabled).toBe(true)

  const next = armies()

  next[0].slots = []
  next[1].slots = [unit(10, 'Pikemen', 15), unit(11, 'Archers', 1)]

  expect(view.panel.refreshArmies(next)).toBe(true)

  expect(garrison.getAttribute('aria-label')).toBe('Garnison')
  expect(toHero.disabled).toBe(true)
  expect(toGarrison.disabled).toBe(false)
  expect(upgradeButtons(garrison)[0].disabled).toBe(true)

  await user.click(toGarrison)

  expect(view.onTransferAll).toHaveBeenLastCalledWith(2, 1)
})

it('handles armies without slots, a missing portrait and a renamed roster', async () => {
  localeSession.language = 'fr'

  const bare = [
    { id: 1, name: 'Vide' },
    { id: 2, name: 'Autre', slots: [unit(1, 'Nain', 4)] },
  ]
  const view = renderArmyPanel({
    body: document.body.appendChild(document.createElement('div')),
    armies: bare,
    onMove: vi.fn(),
    showVisitorPlaceholder: true,
    onTransferAll: vi.fn(),
  })

  expect(within(view).getByText('Tout vers Vide')).toBeTruthy()
  expect(within(view).getByRole('status').textContent).toBe(
    'Choisis une troupe, puis sa destination.',
  )
  expect(within(view).queryByRole('button', { name: 'Plus' })).toBeNull()

  const renamed = [{ id: 1, name: 'Renommée', slots: [] }, bare[1]]

  expect(view.refreshArmies(renamed)).toBe(true)

  const empty = renderArmyPanel({
    body: document.body.appendChild(document.createElement('div')),
  })

  expect(empty.dataset.armyCount).toBe('0')
})

it('covers French refresh labels, id-less units and guarded actions', async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  localeSession.language = 'fr'

  const plain = renderArmyPanel({
    body: document.body.appendChild(document.createElement('div')),
    armies: armies(),
    onMove: vi.fn(),
  })
  const inPlain = within(plain)

  const pick = (name) =>
    user.click(inPlain.getByRole('button', { name: new RegExp(name, 'u') }))

  await pick('^Garrison, emplacement 1 : Pikemen')
  await user.click(inPlain.getByRole('checkbox', { name: 'Scinder' }))
  await pick('^Hero "Orrin", emplacement 1 : Pikemen')
  await user.clear(inPlain.getByRole('spinbutton'))
  await user.type(inPlain.getByRole('spinbutton'), '40')
  await pick('^Garrison, emplacement 2 : libre')

  expect(inPlain.getByRole('status').textContent).toBe(
    'Pikemen × 12 · Choisis la destination.',
  )

  const french = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  const loose = armies()

  loose[0].slots = [{ name: 'Sans id', count: 2 }, null, null]

  expect(french.panel.refreshArmies(loose)).toBe(true)
  expect(french.slot(1, 0).getAttribute('aria-label')).toBe(
    'Garrison, emplacement 1 : Sans id, 2 créatures',
  )
  expect(within(french.slot(1, 2)).getByText('Libre')).toBeTruthy()

  within(french.slot(1, 0)).getByText('2').remove()
  loose[0].slots[0] = { name: 'Autre', count: 1 }

  expect(french.panel.refreshArmies(loose)).toBe(true)

  const details = within(french.panel).getByText('Fiche')
  const manage = within(french.panel).getByText('Gérer')

  details.disabled = false
  manage.disabled = false
  await user.click(details)
  await user.click(manage)

  expect(french.onInfo).not.toHaveBeenCalled()

  await user.click(transferButton(french, 'Garrison'))

  expect(french.status()).toBe('Transfert et fusion en cours…')

  const [upgrade] = upgradeButtons(french.panel)

  upgrade.disabled = false
  await user.click(upgrade)

  expect(french.onUpgradeAll).not.toHaveBeenCalled()

  localeSession.language = 'en'

  const lonely = mountArmy(renderArmyPanel, {
    armies: [{ id: 1, name: 'Alone', slots: [{ name: 'Ghost', count: 1 }] }],
    showVisitorPlaceholder: true,
  })

  expect(transferButton(lonely, 'Alone').textContent).toBe('Transfer to hero')
  expect(
    within(lonely.panel).getByText(
      'No visiting hero. Move your hero into this town to exchange troops.',
    ),
  ).toBeTruthy()

  localeSession.language = 'fr'

  const readOnlyFrench = mountArmy(renderArmyPanel, { readOnly: true })

  expect(readOnlyFrench.panel.refreshArmies(armies())).toBe(true)
  expect(readOnlyFrench.status()).toBe('Disponible à ton tour')

  localeSession.language = 'en'

  const readOnly = mountArmy(renderArmyPanel, {
    readOnly: true,
    showVisitorPlaceholder: false,
  })

  await user.click(readOnly.slot(1, 0))

  expect(readOnly.panel.refreshArmies(armies())).toBe(true)
  expect(readOnly.status()).toBe('Available on your turn')
})

it('keeps the chosen troop while it stays in place and forgets it once it changes', async () => {
  localeSession.language = 'en'

  const view = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  const archers = view.slot(1, 2)
  const pikemen = view.slot(1, 0)
  const split = within(view.panel).getByRole('checkbox')
  const amount = within(view.panel).getByRole('spinbutton')
  const next = armies()

  next[1].slots = [unit(10, 'Pikemen', 5)]

  await user.click(pikemen)
  await user.click(split)
  await user.clear(amount)
  await user.type(amount, '4')

  expect(view.panel.refreshArmies(next)).toBe(true)
  expect(pikemen.getAttribute('aria-pressed')).toBe('true')
  expect(split.checked).toBe(true)
  expect(amount.value).toBe('4')

  await user.click(view.slot(2, 3))

  expect(view.onMove).toHaveBeenCalledExactlyOnceWith({
    fromArmy: 1,
    fromSlot: 0,
    toArmy: 2,
    toSlot: 3,
    amount: 4,
  })
  expect(view.panel.refreshArmies(next)).toBe(true)
  expect(pikemen.getAttribute('aria-pressed')).toBe('false')

  await user.click(archers)

  const fewer = armies()

  fewer[0].slots[2] = unit(11, 'Archers', 3)

  expect(view.panel.refreshArmies(fewer)).toBe(true)
  expect(archers.getAttribute('aria-pressed')).toBe('false')
  expect(split.disabled).toBe(true)
})
