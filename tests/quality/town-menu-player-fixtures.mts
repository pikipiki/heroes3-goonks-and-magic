import { within } from 'storybook/test'
import { required } from '../../src/browser/required-value.mts'
import { playerControls } from './mobile-user-fixtures.mts'
import { mountTownMenu } from './town-building-menu-fixtures.mts'

import type { TownFixtureOptions } from './town-building-menu-fixtures.types.mts'
import type { TownMenuPlayer } from './town-menu-player-fixtures.types.mts'

export async function openTownMenu(
  options?: TownFixtureOptions,
): Promise<TownMenuPlayer> {
  const view = await mountTownMenu(options)
  const player = playerControls(view.sheet)
  const body = within(view.body)
  const title: (name: string) => HTMLElement | null = (name) =>
    body.queryByRole('heading', { level: 3, name })
  const tile: (name: string) => HTMLElement | null = (name) =>
    body.queryByRole('button', { name: new RegExp(`^${name}`, 'u') })
  const openBuilding: (name: string) => Promise<void> = (name) =>
    player.user.click(required(tile(name), 'town building button'))
  const step: (name: string | RegExp) => HTMLElement = (name) =>
    body.getByRole('tab', { name })
  const openStep: (name: string | RegExp) => Promise<void> = (name) =>
    player.user.click(step(name))
  const lockedGroup: () => HTMLElement = () =>
    body.getByRole('button', { name: /^À débloquer/u })
  const lockedGroupOpen: () => boolean = () =>
    lockedGroup().getAttribute('aria-expanded') === 'true'
  return {
    ...view,
    player,
    title,
    tile,
    openBuilding,
    step,
    openStep,
    lockedGroup,
    lockedGroupOpen,
  }
}
