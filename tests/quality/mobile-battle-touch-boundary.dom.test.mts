import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { screen, within } from 'storybook/test'
import {
  battleOneClick,
  setBattleOneClick,
} from '../../web/battle-preferences.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { battlePlayer } from './battle-player-fixtures.mts'
import { changeStorageElsewhere } from './browser-signal-fixtures.mts'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mts'
import { installMobileEnv, sendState } from './mobile-fixtures.mts'
import {
  controlPointerCapture,
  gameScene,
  gameShell,
} from './mobile-user-fixtures.mts'

import type { Language } from '../../src/browser/locale-state.mts'
import type { BrowserEnvironment } from './mobile-fixtures.mts'

let environment: BrowserEnvironment
let app: HTMLElement
let scene: HTMLElement
let player: ReturnType<typeof battlePlayer>

beforeAll(async (): Promise<void> => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  app = gameShell()
  scene = gameScene(app)
  controlPointerCapture(scene, true)
  player = battlePlayer()
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('keeps native border controls outside the spell targeting area', async (): Promise<void> => {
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

  const cancelSpell: () => HTMLButtonElement | null = () =>
    within(app).queryByRole<HTMLButtonElement>('button', {
      name: 'Cancel spell',
    })

  const readyCancel = cancelSpell()

  if (readyCancel === null) {
    throw new Error('Missing ready cancel spell action')
  }

  expect(readyCancel.disabled).toBe(false)

  await player.user.click(required(cancelSpell(), 'cancel spell action'))

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 2, 0, 0, 0, 0)

  const pendingCancel = cancelSpell()

  if (pendingCancel === null) {
    throw new Error('Missing pending cancel spell action')
  }

  expect(pendingCancel.disabled).toBe(true)

  sendState(battle, environment)

  expect(cancelSpell()).toBeNull()
  expect(command).toHaveBeenCalledOnce()
})

it('does not send a hex selection while the enemy turn is playing', async (): Promise<void> => {
  const battle = buildRichBattleState({ turn: false, canAct: false })
  const surface = openBattleSurface(environment, app, 'landscape', battle)
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    environment.runtime

  tapBattleCell(
    environment,
    surface,
    required(battle.battleCells[0], 'first battle cell'),
  )

  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()
  expect((await player.openMore('Wait')).disabled).toBe(true)
})

it('explains the exhausted magic turn in English and sends nothing when an enemy is selected', () => {
  const previousPreference = battleOneClick()

  setBattleOneClick(true)

  try {
    const battle = buildRichBattleState({ heroSpellCastLimitReached: true })

    openBattleSurface(environment, app, 'landscape', battle)

    expect(
      within(app).getByText(/Hero magic returns next round\./u),
    ).toBeTruthy()

    const enemy = { ...battle.battleUnits[1], name: 'Goblin' }

    sendState({ ...battle, targetUnit: enemy }, environment)

    expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
  } finally {
    setBattleOneClick(previousPreference)
  }
})

it.each<[Language, string, string]>([
  ['en', 'Heal / Buff', 'Target'],
  ['fr', 'Soin / Bénéfique', 'Cibler'],
])(
  'marks an allied target with a native healing action in %s',
  async (language, badge, targetLabel): Promise<void> => {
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
      await player.pressMore(/^(?:Targets|Cibles)$/u)
      await player.press('Allies')
      await player.chooseTarget(/Pikeman/u)

      const target = player.targetConfirmation()

      expect(target.textContent).toContain(`${targetLabel} · 2. Pikeman`)
      expect(target.textContent).toContain(badge)
      expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()

      await player.user.click(target)

      expect(
        environment.runtime._vcmiMobileCommand,
      ).toHaveBeenCalledExactlyOnceWith(14, 4, healCell.hex, 0, 0, 0)
    } finally {
      localeSession.language = previousLanguage
    }
  },
)

it('waits for the native tactics receipt before offering placement controls', async (): Promise<void> => {
  const pending = buildRichBattleState({
    round: 0,
    tacticsMode: true,
    canEndTactics: false,
  })

  openBattleSurface(environment, app, 'landscape', pending)

  const endPlacement: () => ReturnType<typeof player.button> = () =>
    player.button('⚔ Fight')

  expect(
    within(app).getByText(/Placement en cours de validation/u),
  ).toBeTruthy()
  expect(endPlacement().disabled).toBe(true)

  await player.user.click(endPlacement())

  const command = environment.runtime._vcmiMobileCommand

  expect(command).not.toHaveBeenCalled()

  sendState({ ...pending, canEndTactics: true }, environment)

  expect(endPlacement().disabled).toBe(false)

  await player.user.click(endPlacement())

  expect(command).toHaveBeenCalledExactlyOnceWith(35, 0, 0, 0, 0, 0)
})

it('marks a clear archery target in English and sends a single native attack', async (): Promise<void> => {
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

    await player.pressMore('Targets')

    const confirmation = player.targetConfirmation()

    expect(
      within(confirmation).getByText('◎ Shoot without moving'),
    ).toBeTruthy()
    expect(command).not.toHaveBeenCalled()

    await player.user.click(confirmation)

    expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, shoot.hex, 0, 0, 0)
  } finally {
    localeSession.language = previousLanguage
  }
})

it('distinguishes English ally spells from unavailable targets before casting', async (): Promise<void> => {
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

    await player.pressMore('Targets')

    const confirm = player.targetConfirmation()

    expect(confirm.textContent).toContain('Cast · 1. Archer')
    expect(within(confirm).getByText('+ Spell · Ally')).toBeTruthy()

    const command = environment.runtime._vcmiMobileCommand

    expect(command).not.toHaveBeenCalled()

    await player.user.click(confirm)

    expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, valid.hex, 0, 0, 0)
  } finally {
    localeSession.language = previousLanguage
  }
})

it('labels an English enemy spell target and preserves its native hex', async (): Promise<void> => {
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

    await player.pressMore('Targets')

    const confirm = player.targetConfirmation()

    expect(confirm.textContent).toContain('Gobelin × 15')
    expect(within(confirm).getByText('◇ Spell · Enemy')).toBeTruthy()

    await player.user.click(confirm)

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

  localeSession.language = 'en'

  try {
    localStorage.setItem(key, 'false')
    changeStorageElsewhere(key)

    const battle = buildRichBattleState()
    const [archer, enemy] = battle.battleUnits

    openBattleSurface(environment, app, 'landscape', {
      ...battle,
      battleUnits: [
        archer,
        { ...enemy, attackLosses: { actor: archer.stackId, min: 2, max: 4 } },
      ],
    })

    const originalDescription = scene.getAttribute('aria-label')

    expect(originalDescription).not.toContain('Gobelin : −2–4')

    localStorage.setItem(key, 'true')
    changeStorageElsewhere('unrelated-preference')

    expect(scene.getAttribute('aria-label')).toBe(originalDescription)

    changeStorageElsewhere(key)

    expect(scene.getAttribute('aria-label')).toContain('Gobelin : −2–4')

    localStorage.setItem(key, 'false')
    changeStorageElsewhere(key)

    expect(scene.getAttribute('aria-label')).toBe(originalDescription)

    localStorage.setItem(key, 'true')
    changeStorageElsewhere(key)

    expect(scene.getAttribute('aria-label')).toContain('Gobelin : −2–4')

    sendState({ mode: 'map', turn: true }, environment)
    changeStorageElsewhere(key)

    expect(screen.queryByLabelText('Créature sélectionnée')).toBeNull()
    expect(scene.getAttribute('aria-label')).toBe('Touch game scene')

    localeSession.language = 'fr'
    sendState({ mode: 'map', turn: true }, environment)

    expect(scene.getAttribute('aria-label')).toBe('Scène de jeu tactile')
  } finally {
    if (original === null) localStorage.removeItem(key)
    else localStorage.setItem(key, original)

    changeStorageElsewhere(key)
    localeSession.language = previousLanguage
  }
})
