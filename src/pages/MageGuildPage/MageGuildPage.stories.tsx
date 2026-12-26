import { expect, fn, screen, within } from 'storybook/test'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { MageGuildPage } from './MageGuildPage'
import type { Meta, StoryObj } from '@storybook/react-vite'
import type {
  MageGuildScreenState,
  MageGuildServices,
} from '../../browser/mage-guild.mjs'

const ARROW = {
  id: 15,
  name: 'Magic Arrow',
  description: 'Deals damage.',
  level: 1,
  x: 1,
  y: 2,
}
const HASTE = {
  id: 53,
  name: 'Haste',
  description: 'Increases a troop’s speed.',
  level: 1,
  x: 3,
  y: 4,
}
const FIRST_LEVEL: MageGuildScreenState = {
  guild: { town: 1, levels: 2, built: 1, spells: [ARROW, HASTE] },
  level: 1,
  spellId: null,
  classic: false,
}
const GUILD_STATE = createStateStore(FIRST_LEVEL)
const RESTORE_SCENE = fn<() => void>()

function selectLevel(level: number): void {
  GUILD_STATE.publish({ ...GUILD_STATE.read(), level, spellId: null })
}

function selectSpell(spellId: number): void {
  GUILD_STATE.publish({ ...GUILD_STATE.read(), spellId })
}

function attachScene(): () => void {
  return RESTORE_SCENE
}

function buildingPicture(): undefined {
  return undefined
}

function spellPicture(spellId: number): string {
  return `./web/h3-theme/spells/${spellId}.png`
}

function setupStory(): () => void {
  const language = localeSession.language

  localeSession.language = 'en'
  GUILD_STATE.publish(FIRST_LEVEL)

  return () => {
    localeSession.language = language
  }
}

const SERVICES: MageGuildServices = {
  state: GUILD_STATE,
  send: fn(),
  attachScene,
  actions: {
    chooseLevel: fn(selectLevel),
    chooseSpell: fn(selectSpell),
    press: fn(),
    toggleView: fn(),
  },
  pictures: { building: buildingPicture, spell: spellPicture },
}

const meta = {
  title: 'Pages/Guilde des mages',
  component: MageGuildPage,
  args: { services: SERVICES },
  beforeEach: setupStory,
} satisfies Meta<typeof MageGuildPage>

export default meta

type Story = StoryObj<typeof meta>

const readShelf: Story['play'] = async ({
  args: {
    services: { send },
  },
  canvas,
  userEvent,
}) => {
  const shelf = canvas.getByRole('region', { name: 'Spell level 1' })
  const banner = canvas.getByRole('banner')

  await expect(
    within(banner).getByRole('heading', { name: 'Mage Guild', level: 2 }),
  ).toBeVisible()
  await expect(
    within(shelf).getByRole('button', { name: ARROW.name, pressed: true }),
  ).toBeVisible()
  await expect(
    within(shelf).getByRole('heading', { name: ARROW.name, level: 3 }),
  ).toBeVisible()
  await userEvent.click(within(banner).getByRole('button', { name: 'Close' }))

  await expect(send).toHaveBeenCalledWith(orderCodes.cancel)
}

const chooseSpellAndLevel: Story['play'] = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: HASTE.name }))

  await expect(
    canvas.getByRole('button', { name: HASTE.name, pressed: true }),
  ).toHaveFocus()
  await expect(canvas.getByText(HASTE.description)).toBeVisible()
  await userEvent.click(canvas.getByRole('combobox', { name: 'Spell level' }))
  await userEvent.click(await screen.findByRole('option', { name: 'Level 2' }))

  await expect(
    canvas.getByText('Build this guild level to discover its spells.'),
  ).toBeVisible()
}

export const Bibliotheque: Story = { play: readShelf }

export const SelectionEtNiveauNonConstruit: Story = {
  play: chooseSpellAndLevel,
}
