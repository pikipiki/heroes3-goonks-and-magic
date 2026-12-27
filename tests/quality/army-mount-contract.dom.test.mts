import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createElement } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { createArmyUpgrades } from '../../generated/web/army-upgrades.mjs'
import { createHeroEquipment } from '../../generated/web/hero-equipment.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mjs'
import type { HeroArmyDockSourceProps } from '../../src/components/hero/HeroArmyDock/HeroArmyDock.types'
import type { HeroArmyPanelProps } from '../../src/components/hero/HeroArmyPanel/HeroArmyPanel.types'
import type { ArmyUpgradePageProps } from '../../src/pages/ArmyUpgradePage/ArmyUpgradePage.types'
import type * as MaterialRuntime from '../../src/browser/ui/mui-runtime.mjs'

vi.hoisted(() => {
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue(undefined)
})

const captureQuote = vi.hoisted(() =>
  vi.fn<(props: ArmyUpgradePageProps) => void>(),
)
const captureArmy = vi.hoisted(() =>
  vi.fn<(props: HeroArmyPanelProps) => void>(),
)
const captureDock = vi.hoisted(() =>
  vi.fn<(props: HeroArmyDockSourceProps) => void>(),
)
const HERO_ID = 7
const PIKEMAN = { id: 1, name: 'Pikeman', count: 8 }
const QUOTE = {
  armyId: HERO_ID,
  hash: 8,
  status: 'ready',
  units: [{ id: 2, fromName: 'Pikeman', count: 8 }],
}

function portraitSource(): string {
  return '/portraits/halberdier.png'
}

vi.mock('../../web/ui/mui-runtime.mjs', async (importOriginal) => {
  const original = await importOriginal<typeof MaterialRuntime>()

  function showArmyUpgradePage(
    host: Element,
    props: ArmyUpgradePageProps,
  ): void {
    captureQuote(props)
    original.showArmyUpgradePage(host, props)
  }

  function showHeroArmyPanel(host: Element, props: HeroArmyPanelProps): void {
    captureArmy(props)
    original.showHeroArmyPanel(host, props)
  }

  function showHeroArmyDock(
    host: Element,
    props: HeroArmyDockSourceProps,
  ): void {
    captureDock(props)
    original.showHeroArmyDock(host, props)
  }

  return {
    ...original,
    showArmyUpgradePage,
    showHeroArmyPanel,
    showHeroArmyDock,
  }
})

afterEach(() => {
  captureArmy.mockClear()
  captureQuote.mockClear()
  captureDock.mockClear()
})

it('guards the confirmation port while the quote is missing or the order is pending', () => {
  controlNetworkLimits()

  const { unmount } = render(createElement('main'))

  const root = screen.getByRole('main')
  const command = vi.fn()
  const upgrades = createArmyUpgrades({ root, command, portraitSource })

  upgrades.update({ turn: true })
  upgrades.show(HERO_ID)

  const props = captureQuote.mock.lastCall?.[0]

  expect(props).toBeDefined()

  props?.actions.confirm()

  expect(command).toHaveBeenCalledOnce()

  upgrades.update({ turn: true, armyUpgradeQuote: QUOTE })

  expect(screen.getByText('Pikeman × 8')).toBeTruthy()

  props?.actions.confirm()
  props?.actions.confirm()

  expect(command).toHaveBeenCalledTimes(2)

  upgrades.close()
  unmount()
})

it('ignores a previous army upgrade action once the engine clears the army', async () => {
  const player = userEvent.setup()
  const hero = { id: HERO_ID, name: 'Catherine', owned: true }
  const onUpgradeAll = vi.fn()
  const onManage = vi.fn()

  const { unmount } = render(
    createElement(
      'main',
      null,
      createElement('div', { className: 'mobile-play' }),
    ),
  )

  const root = screen.getByRole('main')
  const equipment = createHeroEquipment({
    root,
    command: vi.fn(),
    onUpgradeAll,
    onManage,
  })

  equipment.update({
    mode: 'hero',
    turn: true,
    heroWindow: hero,
    armies: [{ id: HERO_ID, slots: [PIKEMAN] }],
  })
  await player.click(
    screen.getByRole('button', { name: /^(?:Army|Armée) · /u }),
  )

  const props = captureArmy.mock.lastCall?.[0]
  const dock = captureDock.mock.lastCall?.[0]

  expect(props).toBeDefined()
  expect(dock).toBeDefined()

  equipment.update({ mode: 'hero', turn: true, heroWindow: hero, armies: [] })
  props?.onUpgradeAll()
  dock?.actions.onManage()
  dock?.actions.onToggleSplit(true)

  expect(onUpgradeAll).not.toHaveBeenCalled()
  expect(onManage).not.toHaveBeenCalled()
  expect(screen.queryByRole('spinbutton')).toBeNull()

  equipment.update({ mode: 'map' })
  unmount()
})
