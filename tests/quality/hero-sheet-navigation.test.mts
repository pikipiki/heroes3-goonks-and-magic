import { expect, it, vi } from 'vitest'
import { createHeroSheetNavigation } from '../../generated/web/hero-equipment-actions.mjs'
import { createHeroSession } from '../../src/browser/hero-sheet-data.mts'
import type { HeroWindow } from '../../src/browser/hero-sheet-data.mts'

vi.mock('../../web/ui/mui-runtime.mjs', async () => {
  const { readMessage } = await import('../../src/i18n/messages')

  return { readMessage }
})

const HERO: HeroWindow = {
  id: 21,
  slots: [],
  backpack: [],
  canRebalanceSourceArtifacts: true,
}

function prepareNavigation(heroWindow: HeroWindow) {
  const session = createHeroSession()
  const render = vi.fn()
  const showClassic = vi.fn()
  const command = vi.fn()
  const notify = vi.fn()

  session.state = { mode: 'hero', turn: true, heroWindow }
  session.destination = 19
  session.selected = 0

  const navigation = createHeroSheetNavigation({
    session,
    render,
    showClassic,
    command,
    notify,
  })

  return { session, render, showClassic, command, notify, navigation }
}

it('ignores a disabled option while carrying an artefact and keeps the backpack available', () => {
  const hero = { ...HERO, picked: { name: 'Helm' } }
  const { session, navigation, render, command } = prepareNavigation(hero)

  navigation.chooseNavigation('skills')
  navigation.chooseNavigation('rebalance')

  expect(session.tab).toBe('worn')
  expect(session.destination).toBe(19)
  expect(render).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()

  navigation.chooseNavigation('backpack')

  expect(session.tab).toBe('backpack')
  expect(session.selected).toBeNull()
  expect(session.destination).toBeNull()
  expect(render).toHaveBeenCalledOnce()
  expect(command).not.toHaveBeenCalled()
})

it('runs the one-off action without changing the displayed tab', () => {
  const { session, navigation, showClassic, render, command, notify } =
    prepareNavigation(HERO)

  navigation.chooseNavigation('classic')
  navigation.chooseNavigation('rebalance')

  expect(showClassic).toHaveBeenCalledOnce()
  expect(command).toHaveBeenCalledExactlyOnceWith(102, HERO.id)
  expect(notify).toHaveBeenCalledOnce()
  expect(render).not.toHaveBeenCalled()
  expect(session.tab).toBe('worn')
})
