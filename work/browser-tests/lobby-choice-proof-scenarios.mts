import { required } from '../../src/browser/required-value.mts'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { initial } from './lobby-choice-proof-fixture.mts'

import type { Page, Locator } from 'playwright-core'
import type { setup } from './lobby-choice-proof-fixture.mts'

const labels = {
  en: {
    open: 'New adventure',
    opening: 'Opening game options…',
    start: 'Start adventure',
    castle: /Starting faction Castle Choose castle/,
    tower: /Starting faction Tower Choose castle/,
    castleName: 'Castle',
    faction: 'Your castle',
    hard: 'Hard',
    difficulty: 'Difficulty',
    hardHelp: 'Plan every move',
    map: /Riverlands Browse maps/,
    maps: 'Adventure map',
    details: 'Moon Road M · 4 players · 1 human · 3 computers · Fixed faction',
    sylvia: 'Income for Sylvia',
    kyrre: 'Income for Kyrre',
    generator: 'Random map generator',
    medium: 'Medium',
    underground: 'Underground level',
    players: /^Increase Players on the new map$/,
    humans: /^Increase Human players on the new map/,
    generate: 'Generate and start',
    pending: 'Preparing custom map…',
    end: 'End turn',
  },
  fr: {
    open: 'Nouvelle aventure',
    opening: 'Ouverture des options de partie…',
    start: 'Commencer l’aventure',
    castle: /Faction de départ Château Choisir le château/,
    tower: /Faction de départ Tower Choisir le château/,
    castleName: 'Château',
    faction: 'Ton château',
    hard: 'Difficile',
    difficulty: 'Difficulté',
    hardHelp: 'Planifie chaque mouvement',
    map: /Riverlands Parcourir les cartes/,
    maps: 'Carte d’aventure',
    details:
      'Moon Road M · 4 joueurs · 1 humain · 3 ordinateurs · Faction imposée',
    sylvia: 'Revenus de Sylvia',
    kyrre: 'Revenus de Kyrre',
    generator: 'Générateur de carte aléatoire',
    medium: 'Moyenne',
    underground: 'Niveau souterrain',
    players: /^Augmenter le nombre de joueurs$/,
    humans: /^Augmenter le nombre de joueurs humains$/,
    generate: 'Générer et commencer',
    pending: 'Préparation de la carte personnalisée…',
    end: 'Fin tour',
  },
}

const button = (parent: Page | Locator, name: string | RegExp): Locator =>
  parent.getByRole('button', { name, exact: true })

const radio = (parent: Page | Locator, name: string | RegExp): Locator =>
  parent.getByRole('radio', { name, exact: true })

function dialogue(page: Page, name: string): Locator {
  return page.getByRole('dialog', { name, exact: true })
}

function commandArguments(opcode: number, ...values: number[]): number[] {
  return [opcode, ...values, ...Array<number>(5 - values.length).fill(0)]
}

async function expectCommand(
  bridge: Awaited<ReturnType<typeof setup>>,
  count: number,
  opcode: number,
  ...values: number[]
): Promise<void> {
  await expect.poll(() => bridge.commands.length).toBe(count)
  expect(bridge.commands.at(-1)).toEqual(commandArguments(opcode, ...values))
}

async function choiceScenarios(
  page: Page,
  label: typeof labels.en,
  bridge: Awaited<ReturnType<typeof setup>>,
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  const opening = button(page, label.open)
  await opening.click()
  await expectCommand(bridge, 1, 20)
  await expect(opening).toBeDisabled()
  await expect(page.getByText(label.opening, { exact: true })).toBeVisible()
  bridge.acknowledge(
    { mode: 'lobby', lobbyReady: true },
    { ...initial, players: [] },
  )
  const start = button(page, label.start)
  await expect(start).toBeEnabled()
  const lobbyOpen = await capture()
  await button(page, label.castle).click()
  const faction = dialogue(page, label.faction)
  await expect(button(faction, label.castleName)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(button(faction, 'Tower')).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  const factionOpen = await capture()
  expect(bridge.commands).toHaveLength(1)
  await button(faction, 'Tower').click()
  await expectCommand(bridge, 2, 37, 2)
  await expect(faction).toBeHidden()
  await expect(start).toBeDisabled()
  const towerState = { ...initial, players: [], selectedFaction: 2 }
  bridge.acknowledge({ selectedFaction: 2 }, towerState)
  await expect(start).toBeEnabled()
  await expect(button(page, label.tower)).toBeEnabled()
  await button(page, label.tower).scrollIntoViewIfNeeded()
  const factionSelected = await capture()

  const difficulty = page.getByRole('radiogroup', {
    name: label.difficulty,
    exact: true,
  })
  const hard = radio(difficulty, label.hard)
  await expect(hard).not.toBeChecked()
  await hard.check()
  await expectCommand(bridge, 3, 25, 2)
  await expect(start).toBeDisabled()
  bridge.acknowledge({ difficulty: 2 }, { ...towerState, difficulty: 2 })
  await expect(start).toBeEnabled()
  await expect(hard).toBeChecked()
  await expect(page.getByText(label.hardHelp, { exact: true })).toBeVisible()
  const difficultySelected = await capture()

  await button(page, label.map).click()
  const maps = dialogue(page, label.maps)
  await expect(button(maps, label.details)).toBeVisible()
  await button(maps, label.details).scrollIntoViewIfNeeded()
  const mapDetails = await capture()
  await maps
    .getByRole('heading', { name: label.maps, exact: true })
    .press('Escape')
  await expect(maps).toBeHidden()
  await expect(start).toBeEnabled()
  expect(bridge.commands).toHaveLength(3)

  return {
    lobbyOpen,
    factionOpen,
    factionSelected,
    difficultySelected,
    mapDetails,
  }
}

async function optionsScenarios(
  page: Page,
  label: typeof labels.en,
  bridge: Awaited<ReturnType<typeof setup>>,
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  const start = button(page, label.start)
  await expect(start).toBeEnabled()
  const income = page.getByRole('radiogroup', { name: label.sylvia })
  const otherIncome = page.getByRole('radiogroup', { name: label.kyrre })
  await expect(radio(income, '100 %')).toBeChecked()
  await expect(radio(otherIncome, '100 %')).toBeChecked()
  await radio(income, '85 %').check()
  await expectCommand(bridge, 1, 1210, 0, 85)
  const players = initial.players.map((player, index) => ({
    ...player,
    incomePercent: [85, 70][index],
  }))
  const options = { ...initial, players }
  bridge.acknowledge({ incomePercent: [85, 70] }, options)
  await expect(radio(income, '85 %')).toBeChecked()
  await expect(radio(otherIncome, '70 %')).toBeChecked()
  const gameOptions = await capture()

  const generator = button(page, label.generator)
  await expect(generator).toHaveAttribute('aria-expanded', 'false')
  await generator.click()
  await expect(generator).toHaveAttribute('aria-expanded', 'true')
  await button(page, label.players).click()
  await button(page, label.humans).click()
  const medium = radio(page, label.medium)
  await medium.check()
  const underground = page.getByRole('checkbox', {
    name: label.underground,
    exact: true,
  })
  await underground.check()
  await expect(medium).toBeChecked()
  await expect(underground).toBeChecked()
  expect(bridge.commands).toHaveLength(1)
  const generate = button(page, label.generate)
  await generate.hover()
  await page.mouse.wheel(
    0,
    required(page.viewportSize(), 'lobby viewport').height,
  )
  await expect(generate).toBeInViewport()
  const mapOptions = await capture()

  await generate.click()
  await expectCommand(bridge, 2, 0)
  await expect(start).toBeDisabled()
  await expect(page.getByText(label.pending, { exact: true })).toBeVisible()
  bridge.acknowledge({ mode: 'menu' }, { mode: 'menu' })
  await expectCommand(bridge, 3, 20, 2)
  const reopened = { ...options, lobbyHumanCount: 2 }
  bridge.acknowledge({ mode: 'lobby', lobbyHumanCount: 2 }, reopened)
  await expectCommand(bridge, 4, 48, 3, 2, 72, 1, 0)
  const customMapOptions = { players: 3, humans: 2, size: 72, levels: 2 }
  bridge.acknowledge(
    { customMap: true, customMapOptions },
    { ...reopened, customMap: true, customMapOptions },
  )
  await expectCommand(bridge, 5, 22)
  bridge.acknowledge(
    { mode: 'map', day: 1 },
    { mode: 'map', day: 1, heroId: 7, heroName: 'Sylvia', turn: true },
  )
  await expect(button(page, label.end)).toBeEnabled()
  const mapStarted = await capture()
  expect(bridge.commands).toHaveLength(5)

  return { gameOptions, mapOptions, mapStarted }
}

export function playCase(
  kind: string,
  page: Page,
  locale: keyof typeof labels,
  bridge: Awaited<ReturnType<typeof setup>>,
  capture: () => Promise<Buffer>,
): Promise<Record<string, Buffer>> {
  const play = kind === 'choices' ? choiceScenarios : optionsScenarios

  return play(page, labels[locale], bridge, capture)
}
