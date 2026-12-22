import { within } from 'storybook/test'
import { playerControls } from './mobile-user-fixtures.mjs'
import { mountTownMenu } from './town-building-menu-fixtures.mjs'

export async function openTownMenu(options) {
  const view = await mountTownMenu(options)
  const player = playerControls(view.sheet)
  const body = within(view.body)
  const title = (name) => body.queryByRole('heading', { level: 3, name })
  const tile = (name) =>
    body.queryByRole('button', { name: new RegExp(`^${name}`, 'u') })
  const openBuilding = (name) => player.user.click(tile(name))
  const step = (name) => body.getByRole('tab', { name })
  const openStep = (name) => player.user.click(step(name))
  const lockedGroup = () => body.getByRole('button', { name: /^À débloquer/u })
  const lockedGroupOpen = () =>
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
