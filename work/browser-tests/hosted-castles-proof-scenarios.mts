import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { scenario } from './hosted-castles-proof-fixture.mts'

import type { Locator, Page } from 'playwright'
import type {
  CastleBridge,
  CastleSnapshots,
} from './hosted-castles-proof-scenarios.types.mts'

const labels = {
  en: {
    multiplayer: 'Multiplayer',
    dedicated: 'Dedicated server',
    hosted: 'Multiplayer on a dedicated server',
    create: 'Create new game',
    submit: 'Create match and get code',
    random: 'Random castle',
    randomCard: /Starting faction Random castle Choose castle/,
    castle: 'Castle',
    castleCard: /Starting faction Castle Choose castle/,
    rampartCard: /Starting faction Rampart Choose castle/,
    pickRed: 'Choose castle · Red',
    pickBlue: 'Choose castle · Blue',
    pending: 'Creating the match…',
    ready:
      /Share this code with your guests and (?:start the match|launch the game) so they can join\./,
    launch: 'Launch game',
  },
  fr: {
    multiplayer: 'Multijoueur',
    dedicated: 'Serveur dédié',
    hosted: 'Multijoueur sur serveur dédié',
    create: 'Créer une partie',
    submit: 'Créer la partie et obtenir le code',
    random: 'Château aléatoire',
    randomCard: /Faction de départ Château aléatoire Choisir le château/,
    castle: 'Château',
    castleCard: /Faction de départ Château Choisir le château/,
    rampartCard: /Faction de départ Rampart Choisir le château/,
    pickRed: 'Choisir le château · Rouge',
    pickBlue: 'Choisir le château · Bleu',
    pending: 'Création de la partie…',
    ready:
      'Partage ce code avec tes invités et lance la partie pour qu’ils puissent rejoindre.',
    launch: 'Lancer la partie',
  },
}
const button = (parent: Page | Locator, name: string | RegExp): Locator =>
  parent.getByRole('button', { name, exact: true })
const dialog = (page: Page, name: string): Locator =>
  page.getByRole('dialog', { name, exact: true })
export const expectedSettings = {
  players: 2,
  scenario,
  cheatsAllowed: false,
  humanSeats: [0, 1],
  turnMinutes: 0,
  factions: [0, 1],
  codeFormat: 'room',
}

export async function playCase<Snapshot>(
  page: Page,
  locale: keyof typeof labels,
  bridge: CastleBridge,
  capture: () => Promise<Snapshot>,
): Promise<CastleSnapshots<Snapshot>> {
  const label = labels[locale]
  await button(page, label.multiplayer).press('Enter')
  await button(page, label.dedicated).press('Enter')
  const hosted = dialog(page, label.hosted)
  await button(hosted, label.create).press('Enter')
  const submit = button(hosted, label.submit)
  await expect(submit).toBeEnabled()
  await expect.poll(() => bridge.queries).toEqual([['2', '1']])
  expect(bridge.requests).toEqual([])

  const randomCards = button(hosted, label.randomCard)
  await expect(randomCards).toHaveCount(2)
  await randomCards.first().press('Enter')
  const red = dialog(page, label.pickRed)
  await expect(button(red, label.random)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(button(red, label.castle)).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await button(red, label.castle).press('Enter')
  await expect(red).toBeHidden()
  const redCard = button(hosted, label.castleCard)
  await expect(redCard).toBeFocused()
  await redCard.scrollIntoViewIfNeeded()
  const redSelected = await capture()

  await expect(randomCards).toHaveCount(1)
  await randomCards.press('Enter')
  const blue = dialog(page, label.pickBlue)
  await expect(button(blue, label.random)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(button(blue, 'Rampart')).toHaveAttribute('aria-pressed', 'false')
  const bluePicker = await capture()
  await button(blue, 'Rampart').press('Enter')
  await expect(blue).toBeHidden()
  const blueCard = button(hosted, label.rampartCard)
  await expect(blueCard).toBeFocused()
  await expect(redCard).toBeVisible()
  expect(bridge.requests).toEqual([])
  await blueCard.scrollIntoViewIfNeeded()
  const blueSelected = await capture()

  await submit.press('Enter')
  await expect.poll(() => bridge.requests).toEqual([expectedSettings])
  expect(bridge.requestsIds).toHaveLength(1)
  expect(bridge.requestsIds[0]).toMatch(
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i,
  )
  await expect(submit).toBeDisabled()
  await expect(hosted.getByText(label.pending, { exact: true })).toBeVisible()
  bridge.acknowledge()
  await expect(hosted.getByText(label.ready, { exact: true })).toBeVisible()
  await expect(button(hosted, label.launch)).toBeEnabled()
  await expect(submit).toBeHidden()
  expect(bridge.requests).toEqual([expectedSettings])
  return { redSelected, bluePicker, blueSelected }
}
