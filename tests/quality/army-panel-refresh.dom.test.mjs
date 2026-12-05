import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { renderArmyPanel } from '../../web/army-panel.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { armies, mountArmy, unit } from './army-panel-fixtures.mjs'

beforeEach(() => {
  vi.stubGlobal('CSS', {
    escape: (value) => String(value).replace(/["\\]/g, '\\$&'),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
  localeSession.language = 'en'
  installScreenComponents().dispose()
  document.body.innerHTML = ''
})

const transferButton = (view, name) =>
  view.panel.querySelector(
    `.army-roster[aria-label="${CSS.escape(name)}"] .army-transfer-all`,
  )

it('transfers whole armies and unlocks after a refresh or a timeout', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  const view = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  const toHero = transferButton(view, 'Hero "Orrin"')
  expect(toHero.textContent).toBe('All to Hero "Orrin"')
  expect(toHero.getAttribute('aria-label')).toBe(
    'Transfer all: Garrison → Hero "Orrin"',
  )
  expect(view.panel.querySelectorAll('.army-upgrade-all')).toHaveLength(2)
  toHero.click()
  expect(view.onTransferAll).toHaveBeenCalledWith(1, 2)
  expect(toHero.getAttribute('aria-busy')).toBe('true')
  expect(view.status()).toBe('Transferring and merging…')
  toHero.click()
  view.slot(1, 0).click()
  view.panel.querySelector('.army-upgrade-all').click()
  expect(view.onTransferAll).toHaveBeenCalledOnce()
  expect(view.onUpgradeAll).not.toHaveBeenCalled()
  vi.advanceTimersByTime(4000)
  expect(toHero.hasAttribute('aria-busy')).toBe(false)
  expect(view.panel.querySelector('.army-back').disabled).toBe(false)
  view.panel.querySelector('.army-upgrade-all').click()
  expect(view.onUpgradeAll).toHaveBeenCalledWith(1)
  transferButton(view, 'Garrison').click()
  const next = armies()
  next[1].slots = [unit(10, 'Pikemen', 3), unit(12, 'Griffins', 2)]
  expect(view.panel.refreshArmies(next)).toBe(true)
  expect(
    view.panel.querySelector('.army-transfer-all').hasAttribute('aria-busy'),
  ).toBe(false)
})

it('explains the missing visitor and disables impossible transfers, in French', () => {
  localeSession.language = 'fr'
  const lonely = [{ id: 1, name: 'Garnison', slots: [] }]
  const view = mountArmy(renderArmyPanel, {
    armies: lonely,
    showVisitorPlaceholder: true,
  })
  const transfer = view.panel.querySelector('.army-transfer-all')
  expect(transfer.textContent).toBe('Transférer vers le héros')
  expect(transfer.getAttribute('aria-label')).toBe('Aucun héros en visite')
  expect(transfer.disabled).toBe(true)
  expect(view.panel.querySelector('.army-absent h3').textContent).toBe(
    'Héros en visite',
  )
  expect(view.panel.querySelector('.army-upgrade-all').disabled).toBe(true)
  expect(view.panel.dataset.armyCount).toBe('2')
  expect(view.slot(1, 0).getAttribute('aria-label')).toBe(
    'Garnison, emplacement 1 : libre',
  )
  expect(view.panel.querySelector('.army-slot-name').textContent).toBe('Libre')
  transfer.disabled = false
  transfer.click()
  expect(view.onTransferAll).not.toHaveBeenCalled()
  const named = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  expect(transferButton(named, 'Garrison').textContent).toBe(
    'Tout vers Garrison',
  )
  expect(named.slot(1, 0).getAttribute('aria-label')).toBe(
    'Garrison, emplacement 1 : Pikemen, 12 créatures',
  )
})

it('refreshes slots in place and rejects a different roster shape', () => {
  const view = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  view.slot(1, 0).click()
  const art = view.slot(1, 0).querySelector('.army-slot-art')
  expect(view.panel.refreshArmies(armies().slice(0, 1))).toBe(false)
  expect(view.panel.refreshArmies([armies()[1], armies()[0]])).toBe(false)
  const next = armies()
  next[0].slots = [unit(10, 'Pikemen', 9), unit(13, 'Monks', 2), null]
  next[1].slots = []
  expect(view.panel.refreshArmies(next)).toBe(true)
  expect(view.slot(1, 0).querySelector('.army-slot-art')).toBe(art)
  expect(view.slot(1, 0).querySelector('.army-slot-count').textContent).toBe(
    '9',
  )
  expect(view.slot(1, 1).querySelector('.army-slot-name').textContent).toBe(
    'Monks',
  )
  expect(view.slot(1, 1).querySelector('img').alt).toBe('Monks')
  expect(view.slot(1, 2).hasAttribute('data-empty')).toBe(true)
  expect(view.slot(1, 2).querySelector('.army-slot-count').textContent).toBe('')
  expect(view.slot(2, 0).querySelector('.army-slot-name').textContent).toBe(
    'Empty',
  )
  expect(view.slot(1, 0).getAttribute('aria-pressed')).toBe('false')
  expect(transferButton(view, 'Garrison').disabled).toBe(true)
  expect(view.panel.querySelectorAll('.army-upgrade-all')[1].disabled).toBe(
    true,
  )
  expect(view.panel.refreshArmies(next)).toBe(true)
  view.slot(1, 1).querySelector('.army-slot-count').remove()
  view.slot(1, 1).querySelector('.army-slot-name').remove()
  next[0].slots[1] = unit(13, 'Monks', 3)
  expect(view.panel.refreshArmies(next)).toBe(true)
  view.slot(1, 1).querySelector('.army-slot-art').remove()
  next[0].slots[1] = unit(14, 'Zealots', 1)
  expect(view.panel.refreshArmies(next)).toBe(true)
  const nextFew = [next[0], { ...next[1], slots: undefined }]
  expect(view.panel.refreshArmies(nextFew)).toBe(true)
  expect(view.panel.refreshArmies()).toBe(false)
})

it('reenables transfer controls when the roster has been translated', () => {
  const view = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  const roster = view.slot(1, 0).closest('.army-roster')
  const toGarrison = roster.querySelector('.army-transfer-all')
  const toHero = transferButton(view, 'Hero "Orrin"')
  roster.setAttribute('aria-label', 'Garnison')

  toHero.click()
  expect(toGarrison.disabled).toBe(true)
  const next = armies()
  next[0].slots = []
  next[1].slots = [unit(10, 'Pikemen', 15), unit(11, 'Archers', 1)]
  expect(view.panel.refreshArmies(next)).toBe(true)

  expect(roster.getAttribute('aria-label')).toBe('Garnison')
  expect(toHero.disabled).toBe(true)
  expect(toGarrison.disabled).toBe(false)
  expect(roster.querySelector('.army-upgrade-all').disabled).toBe(true)
  toGarrison.click()
  expect(view.onTransferAll).toHaveBeenLastCalledWith(2, 1)
})

it('handles armies without slots, a missing portrait and a renamed roster', () => {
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
  expect(view.querySelector('.army-transfer-all').textContent).toBe(
    'Tout vers Vide',
  )
  expect(view.querySelector('.army-selection').textContent).toBe(
    'Choisis une troupe, puis sa destination.',
  )
  expect(view.querySelector('.ui-overflow-trigger')).toBeNull()
  const renamed = [{ id: 1, name: 'Renommée', slots: [] }, bare[1]]
  expect(view.refreshArmies(renamed)).toBe(true)
  const empty = renderArmyPanel({
    body: document.body.appendChild(document.createElement('div')),
  })
  expect(empty.dataset.armyCount).toBe('0')
})

it('covers French refresh labels, id-less units and guarded actions', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  localeSession.language = 'fr'
  const plain = renderArmyPanel({
    body: document.body.appendChild(document.createElement('div')),
    armies: armies(),
    onMove: vi.fn(),
  })
  const pick = (army, slot) =>
    plain.querySelector(`[data-army="${army}"][data-slot="${slot}"]`).click()
  pick(1, 0)
  plain.querySelector('#army-split').checked = true
  pick(2, 0)
  plain.querySelector('input[type=number]').value = '40'
  pick(1, 1)
  expect(plain.querySelector('.army-selection').textContent).toBe(
    'Pikemen × 12 · Choisis la destination.',
  )
  const french = mountArmy(renderArmyPanel, { showVisitorPlaceholder: true })
  const loose = armies()
  loose[0].slots = [{ name: 'Sans id', count: 2 }, null, null]
  expect(french.panel.refreshArmies(loose)).toBe(true)
  expect(french.slot(1, 0).getAttribute('aria-label')).toBe(
    'Garrison, emplacement 1 : Sans id, 2 créatures',
  )
  expect(french.slot(1, 2).querySelector('.army-slot-name').textContent).toBe(
    'Libre',
  )
  french.slot(1, 0).querySelector('.army-slot-count').remove()
  loose[0].slots[0] = { name: 'Autre', count: 1 }
  expect(french.panel.refreshArmies(loose)).toBe(true)
  const details = [...french.panel.querySelectorAll('button')].find(
    (button) => button.textContent === 'Fiche',
  )
  const manage = [...french.panel.querySelectorAll('button')].find(
    (button) => button.textContent === 'Gérer',
  )
  details.disabled = false
  manage.disabled = false
  details.click()
  manage.click()
  expect(french.onInfo).not.toHaveBeenCalled()
  french.panel.querySelector('.army-transfer-all').click()
  expect(french.status()).toBe('Transfert et fusion en cours…')
  const upgrade = french.panel.querySelector('.army-upgrade-all')
  upgrade.disabled = false
  upgrade.click()
  expect(french.onUpgradeAll).not.toHaveBeenCalled()
  vi.advanceTimersByTime(4000)
  localeSession.language = 'en'
  const lonely = mountArmy(renderArmyPanel, {
    armies: [{ id: 1, name: 'Alone', slots: [{ name: 'Ghost', count: 1 }] }],
    showVisitorPlaceholder: true,
  })
  expect(lonely.panel.querySelector('.army-transfer-all').textContent).toBe(
    'Transfer to hero',
  )
  expect(lonely.panel.querySelector('.army-absent p').textContent).toBe(
    'No visiting hero. Move your hero into this town to exchange troops.',
  )
  localeSession.language = 'fr'
  const readOnlyFrench = mountArmy(renderArmyPanel, { readOnly: true })
  expect(readOnlyFrench.panel.refreshArmies(armies())).toBe(true)
  expect(readOnlyFrench.status()).toBe('Disponible à ton tour')
  localeSession.language = 'en'
  const readOnly = mountArmy(renderArmyPanel, {
    readOnly: true,
    showVisitorPlaceholder: false,
  })
  readOnly.slot(1, 0).click()
  expect(readOnly.panel.refreshArmies(armies())).toBe(true)
  expect(readOnly.status()).toBe('Available on your turn')
})
