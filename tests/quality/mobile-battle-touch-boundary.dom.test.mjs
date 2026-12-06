import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import {
  battleOneClick,
  setBattleOneClick,
} from '../../web/battle-preferences.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let app

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  app = document.querySelector('#mobile-app')
  app.querySelector('#mobile-scene').setPointerCapture = vi.fn()
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('keeps native border controls outside the spell targeting area', () => {
  const battle = buildRichBattleState()
  const surface = openBattleSurface(environment, app, 'landscape', battle)
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime
  const border = { x: 25, y: 200 }

  tapBattleCell(environment, surface, border)
  expect(pointer).toHaveBeenCalledExactlyOnceWith(border.x, border.y, 1)
  expect(command).not.toHaveBeenCalled()
  pointer.mockClear()

  sendState(
    { ...battle, spellTargeting: true, selectedSpell: 'Shield' },
    environment,
  )
  tapBattleCell(environment, surface, border)
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  const magic = () =>
    app.querySelector('.battle-tools [data-ui="battle-magic"]')
  expect(magic().getAttribute('aria-label')).toBe('Cancel selected spell')
  expect(magic().disabled).toBe(false)
  magic().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)
  expect(magic().disabled).toBe(true)

  sendState(battle, environment)
  expect(magic().getAttribute('aria-label')).toBe('Magic')
  expect(magic().disabled).toBe(false)
  expect(command).toHaveBeenCalledOnce()
})

it('does not send a hex selection while the enemy turn is playing', () => {
  const battle = buildRichBattleState({ turn: false, canAct: false })
  const surface = openBattleSurface(environment, app, 'landscape', battle)
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime
  tapBattleCell(environment, surface, battle.battleCells[0])
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  expect(app.querySelector('[data-ui="wait"]').disabled).toBe(true)
})

it('explains direct movement, the exhausted magic turn and the selected enemy in English', () => {
  const previousPreference = battleOneClick()
  setBattleOneClick(true)
  try {
    const battle = buildRichBattleState({ heroSpellCastLimitReached: true })
    openBattleSurface(environment, app, 'landscape', battle)
    expect(app.querySelector('.scene-hint').textContent).toBe(
      'Tap a reachable hex to move your troop there.',
    )
    expect(app.querySelector('.battle-selection').textContent).toContain(
      'Hero magic returns next round.',
    )

    const enemy = { ...battle.battleUnits[1], name: 'Goblin' }
    sendState({ ...battle, targetUnit: enemy }, environment)
    expect(app.querySelector('.scene-hint').textContent).toBe(
      'Goblin × 15 — Confirm your action.',
    )
    expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
  } finally {
    setBattleOneClick(previousPreference)
  }
})

it.each([
  ['en', 'Heal / Buff', 'Target'],
  ['fr', 'Soin / Bénéfique', 'Cibler'],
])(
  'marks an allied target with a native healing action in %s',
  (language, badge, targetLabel) => {
    const previousLanguage = localeSession.language
    localeSession.language = language
    try {
      vi.advanceTimersByTime(600)
      const battle = buildRichBattleState()
      const ally = { ...battle.activeUnit, stackId: 4, name: 'Pikeman', x: 292 }
      const healCell = { hex: 23, x: ally.x, y: ally.y, actionLabel: 'Heal' }
      openBattleSurface(environment, app, 'landscape', {
        ...battle,
        battleUnits: [...battle.battleUnits, ally],
        battleCells: [...battle.battleCells, healCell],
      })
      app.querySelector('[data-ui="targets"]').click()
      app.querySelector('[data-ui="battle-allies"]').click()
      const select = app.querySelector('[data-target-select]')
      select.value = `${ally.x},${ally.y}`
      select.dispatchEvent(new Event('change', { bubbles: true }))

      const target = app.querySelector('[data-ui="target-picker-confirm"]')
      expect(target.textContent).toContain(`${targetLabel} · 2. Pikeman`)
      expect(
        target.querySelector('.spell-ally-indicator').textContent,
      ).toContain(badge)
      expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
      target.click()
      expect(
        environment.runtime._vcmiMobileCommand,
      ).toHaveBeenCalledExactlyOnceWith(14, 4, healCell.hex, 0, 0, 0)
    } finally {
      localeSession.language = previousLanguage
    }
  },
)

it('waits for the native tactics receipt before offering placement controls', () => {
  const pending = buildRichBattleState({
    round: 0,
    tacticsMode: true,
    canEndTactics: false,
  })
  openBattleSurface(environment, app, 'landscape', pending)
  const endPlacement = () => app.querySelector('[data-ui="end-tactics"]')
  expect(app.querySelector('.battle-selection').textContent).toContain(
    'Placement en cours de validation',
  )
  expect(endPlacement().disabled).toBe(true)
  endPlacement().click()
  const command = environment.runtime._vcmiMobileCommand
  expect(command).not.toHaveBeenCalled()

  sendState({ ...pending, canEndTactics: true }, environment)
  expect(endPlacement().disabled).toBe(false)
  endPlacement().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(35, 0, 0, 0, 0, 0)
})

it('marks a clear archery target in English and sends a single native attack', () => {
  const previousLanguage = localeSession.language
  localeSession.language = 'en'
  try {
    vi.advanceTimersByTime(600)
    const battle = buildRichBattleState()
    const [archer, enemy, blockedEnemy] = battle.battleUnits
    const target = { ...enemy, canShootAt: true }
    const shoot = { hex: 25, x: target.x, y: target.y, actionLabel: 'Shoot' }
    const command = environment.runtime._vcmiMobileCommand
    openBattleSurface(environment, app, 'landscape', {
      ...battle,
      battleUnits: [archer, target, blockedEnemy],
      battleCells: [battle.battleCells[0], shoot],
    })

    app.querySelector('[data-ui="targets"]').click()
    const confirmation = app.querySelector('[data-ui="target-picker-confirm"]')
    expect(confirmation.querySelector('.ranged-indicator').textContent).toBe(
      '◎ Shoot without moving',
    )
    expect(command).not.toHaveBeenCalled()
    confirmation.click()
    expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, shoot.hex, 0, 0, 0)
  } finally {
    localeSession.language = previousLanguage
  }
})

it('distinguishes English ally spells from unavailable targets before casting', () => {
  const previousLanguage = localeSession.language
  localeSession.language = 'en'
  try {
    vi.advanceTimersByTime(600)
    const battle = buildRichBattleState()
    const [archer, enemy] = battle.battleUnits
    const valid = { hex: 12, x: archer.x, y: archer.y, spellTarget: true }
    const invalid = { hex: 25, x: enemy.x, y: enemy.y, spellTarget: false }
    openBattleSurface(environment, app, 'landscape', {
      ...battle,
      spellTargeting: true,
      selectedSpell: 'Shield',
      battleUnits: [archer, enemy],
      battleCells: [valid, invalid],
    })

    const unavailable = app.querySelector(
      `[data-battle-target="${enemy.x},${enemy.y}"]`,
    )
    expect(unavailable.disabled).toBe(true)
    expect(unavailable.textContent).toContain('⊘ Cannot target')
    app.querySelector('[data-ui="targets"]').click()
    const confirm = app.querySelector('[data-ui="target-picker-confirm"]')
    expect(confirm.textContent).toContain('Cast · 1. Archer')
    expect(confirm.querySelector('.spell-ally-indicator').textContent).toBe(
      '+ Spell · Ally',
    )
    const command = environment.runtime._vcmiMobileCommand
    expect(command).not.toHaveBeenCalled()
    confirm.click()
    expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, valid.hex, 0, 0, 0)
  } finally {
    localeSession.language = previousLanguage
  }
})

it('labels an English enemy spell target and preserves its native hex', () => {
  const previousLanguage = localeSession.language
  localeSession.language = 'en'
  try {
    vi.advanceTimersByTime(600)
    const battle = buildRichBattleState()
    const [archer, enemy] = battle.battleUnits
    openBattleSurface(environment, app, 'landscape', {
      ...battle,
      spellTargeting: true,
      selectedSpell: 'Magic Arrow',
      battleUnits: [archer, enemy],
      battleCells: [
        { hex: 12, x: archer.x, y: archer.y, spellTarget: false },
        { hex: 25, x: enemy.x, y: enemy.y, spellTarget: true },
      ],
    })

    app.querySelector('[data-ui="targets"]').click()
    const confirm = app.querySelector('[data-ui="target-picker-confirm"]')
    expect(confirm.textContent).toContain('Gobelin × 15')
    expect(confirm.querySelector('.spell-enemy-indicator').textContent).toBe(
      '◇ Spell · Enemy',
    )
    confirm.click()
    expect(
      environment.runtime._vcmiMobileCommand,
    ).toHaveBeenCalledExactlyOnceWith(14, 3, 25, 0, 0, 0)
  } finally {
    localeSession.language = previousLanguage
  }
})

it('refreshes accessible combat estimates when the matching preference changes in another tab', () => {
  const previousLanguage = localeSession.language
  const key = 'heroes-goonk.battle-loss-estimates'
  const original = localStorage.getItem(key)
  const dispatchPreference = (changedKey) =>
    window.dispatchEvent(new StorageEvent('storage', { key: changedKey }))
  localeSession.language = 'en'
  try {
    localStorage.setItem(key, 'false')
    dispatchPreference(key)
    const battle = buildRichBattleState()
    const [archer, enemy] = battle.battleUnits
    openBattleSurface(environment, app, 'landscape', {
      ...battle,
      battleUnits: [
        archer,
        { ...enemy, attackLosses: { actor: archer.stackId, min: 2, max: 4 } },
      ],
    })
    const scene = app.querySelector('#mobile-scene')
    const originalDescription = scene.getAttribute('aria-label')
    expect(originalDescription).not.toContain('Gobelin : −2–4')

    localStorage.setItem(key, 'true')
    dispatchPreference('unrelated-preference')
    expect(scene.getAttribute('aria-label')).toBe(originalDescription)
    dispatchPreference(key)
    expect(scene.getAttribute('aria-label')).toContain('Gobelin : −2–4')
    localStorage.setItem(key, 'false')
    dispatchPreference(key)
    expect(scene.getAttribute('aria-label')).toBe(originalDescription)
    localStorage.setItem(key, 'true')
    dispatchPreference(key)
    expect(scene.getAttribute('aria-label')).toContain('Gobelin : −2–4')
    sendState({ mode: 'map', turn: true }, environment)
    dispatchPreference(key)
    expect(app.querySelector('.battle-panel')).toBeNull()
    expect(scene.getAttribute('aria-label')).toBe('Touch game scene')
    localeSession.language = 'fr'
    sendState({ mode: 'map', turn: true }, environment)
    expect(scene.getAttribute('aria-label')).toBe('Scène de jeu tactile')
  } finally {
    if (original === null) localStorage.removeItem(key)
    else localStorage.setItem(key, original)
    dispatchPreference(key)
    localeSession.language = previousLanguage
  }
})
