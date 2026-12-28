import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import {
  openHeroSheet,
  selectHeroSection,
  stowWornArtifacts,
} from './native-hero-sheet.mjs'
import { chooseAction, closePanel } from './native-journey.mjs'
import { place, placeHero, placeTown, troops } from './native-services-map.mjs'
import {
  armyOf,
  gold,
  playServices,
  spent,
  walkTo,
} from './native-services-steps.mjs'

const sword = 'Sword of Hellfire'
const helm = 'Helm of Heavenly Enlightenment'
const swordAttack = 6
const spellBookPrice = 500
const lessonExperience = 1000
const artifactLandscape = { width: 844, height: 390 }
const minimumArtifactTarget = 44

const readyForOrders = ({ page }, name = 'Troops') =>
  page
    .getByRole('navigation', { name: 'Game actions' })
    .getByRole('button', { name, exact: true })
    .waitFor()

async function openSheet(journey) {
  await readyForOrders(journey)
  return openHeroSheet(journey, 'en')
}

async function liftSword(journey) {
  const { page, engine } = journey
  await selectHeroSection(journey, 'en', 'backpack')
  await page.getByRole('button', { name: `: ${sword}` }).tap()
  await page.getByRole('button', { name: 'Move', exact: true }).tap()
  await engine.until(
    ({ heroWindow }) => heroWindow?.picked,
    'The engine lifts the sword',
  )
}

const carriedItems = ({ slots, backpack, primarySkills }) => ({
  primarySkills,
  items: [...slots, ...backpack].map(({ name }) => name).filter(Boolean),
})

async function cancelMove(journey, before) {
  const { page, engine } = journey
  await liftSword(journey)
  await page.getByRole('button', { name: 'Cancel', exact: true }).tap()
  const { heroWindow } = await engine.until(
    (state) => state.heroWindow && !state.heroWindow.picked,
    'The engine drops the sword',
  )
  assert.deepEqual(carriedItems(heroWindow), carriedItems(before))
}

async function confirmSwordAfterRotation(page) {
  const portrait = page.viewportSize()
  assert(portrait, 'The artefact journey starts with a mobile viewport')

  const confirmation = page.getByRole('button', { name: /^Confirm$/u })
  for (const viewport of [artifactLandscape, portrait]) {
    await page.setViewportSize(viewport)
    await confirmation.tap({ trial: true })
    const bounds = await confirmation.boundingBox()

    assert(bounds, 'The confirmation remains visible after rotating')
    assert(bounds.width >= minimumArtifactTarget)
    assert(bounds.height >= minimumArtifactTarget)
    assert(bounds.x >= 0 && bounds.y >= 0)
    assert(bounds.x + bounds.width <= viewport.width + 1)
    assert(bounds.y + bounds.height <= viewport.height + 1)
  }

  await page.keyboard.press('Enter')
}

async function equipSword(journey) {
  const { page, engine } = journey
  await stowWornArtifacts(journey, 'en')
  const { heroWindow: before } = await openSheet(journey)
  await cancelMove(journey, before)
  await liftSword(journey)
  await selectHeroSection(journey, 'en', 'equipment')
  await page.getByRole('button', { name: /^Right hand: /u }).tap()
  await confirmSwordAfterRotation(page)
  const { heroWindow } = await engine.until(
    (state) =>
      !state.heroWindow?.picked &&
      state.heroWindow?.primarySkills[0] ===
        before.primarySkills[0] + swordAttack,
    'The worn sword raises the attack skill',
  )
  assert.equal(heroWindow.primarySkills[1], before.primarySkills[1])
  await page.getByRole('button', { name: `Right hand: ${sword}` }).waitFor()
  return before.primarySkills[0]
}

async function stowSword(journey, bareAttack) {
  await closePanel(journey, 'map')
  await readyForOrders(journey)
  await stowWornArtifacts(journey, 'en')
  const { heroWindow } = await openSheet(journey)
  assert.equal(heroWindow.primarySkills[0], bareAttack)
  assert(heroWindow.backpack.some(({ name }) => name === sword))
}

async function chooseCompanion(journey) {
  const { page, engine } = journey
  await page.getByRole('combobox', { name: 'Hero sheet section' }).tap()
  await page.getByRole('option', { name: 'Henchman' }).tap()
  await page.getByText('No companion selected.').waitFor()
  await page.getByRole('button', { name: /^Griffin/u }).tap()
  await engine.until(
    ({ heroWindow }) => heroWindow?.henchman?.unit?.name === 'Griffin',
    'The griffin becomes the companion',
  )
  await page.getByRole('heading', { name: /^Griffin/u }).waitFor()
  await closePanel(journey, 'map')
  await engine.until(
    (state) =>
      armyOf(state, 'Christian').some(
        ([name, count]) => name === 'Griffin' && count === 3,
      ),
    'One griffin leaves the army',
  )
}

async function transfer({ page }, item, destination) {
  await page.getByRole('button', { name: `Christian, ${item}` }).tap()
  await page
    .getByRole('region', { name: 'Edric' })
    .getByRole('button', { name: destination })
    .first()
    .tap()
  await page.getByRole('button', { name: 'Confirm transfer' }).tap()
  await page.getByRole('button', { name: `Edric, ${item}` }).waitFor()
  await page
    .getByRole('button', { name: `Christian, ${item}` })
    .waitFor({ state: 'detached' })
}

async function meetEdric(journey) {
  const { page, engine } = journey
  await chooseAction(journey, 'Exchange')
  await engine.untilMode('hero-exchange')
  await transfer(journey, helm, /Place in backpack$/u)
  await page.getByRole('tab', { name: 'Army' }).tap()
  await transfer(journey, 'Archer, 10', /Empty slot$/u)
  await closePanel(journey, 'map')
  const state = await engine.until(
    ({ armies }) => armies?.length > 0,
    'The map publishes the armies',
  )
  assert.deepEqual(armyOf(state, 'Christian'), [
    ['Pikeman', 20],
    ['Griffin', 3],
  ])
}

async function learnSkill(journey) {
  const { page, engine } = journey
  const { heroWindow: before } = await openSheet(journey)
  await closePanel(journey, 'map')
  await walkTo(journey, { right: 0, down: 3 })
  await page
    .getByRole('dialog', { name: 'Learning Stone' })
    .getByRole('button', { name: /Confirm$/u })
    .tap()
  const level = page.getByRole('dialog', { name: 'Level up' })
  await level.waitFor()
  const { choices } = engine.current().dialogPresentation
  const wanted = choices.at(-1).label
  await level.getByRole('button', { name: wanted }).tap()
  await engine.until(
    ({ dialogPresentation }) => dialogPresentation?.choices.at(-1).selected,
    'The last skill is chosen',
  )
  await level.getByRole('button', { name: /Confirm/u }).tap()
  await page
    .getByRole('dialog', { name: 'Commander level up' })
    .getByRole('button', { name: 'Confirm skill' })
    .tap()
  await engine.untilMode('map')
  const { heroWindow } = await openSheet(journey)
  assert.equal(heroWindow.level, before.level + 1)
  assert.equal(heroWindow.experience, before.experience + lessonExperience)
  assert(
    heroWindow.skills.some(
      ({ mastery, name }) => `${mastery}\n${name}` === wanted,
    ),
    'The hero knows the chosen skill',
  )
}

async function readMageGuild(journey) {
  const { page, engine } = journey
  await walkTo(journey, { right: 0, down: -5 })
  await engine.untilMode('town')
  await chooseAction(journey, 'Mage guild')
  const before = await engine.until(
    ({ mode }) => mode === 'dialog',
    'The guild offers a spell book to the visiting hero',
  )
  await page.getByText(/buy a spell book for 500 gold/u).waitFor()
  await page.getByRole('button', { name: /Confirm$/u }).tap()
  await engine.until(
    (state) => spent(before, state, gold) === spellBookPrice,
    'The hero pays the spell book',
  )
  const { mageGuild } = await engine.until(
    (state) => state.mageGuild?.spells?.length > 0,
    'The guild publishes its spells',
  )
  assert.deepEqual(mageGuild.spells.map(({ name }) => name).sort(), [
    'Haste',
    'Magic Arrow',
  ])
  for (const name of ['Haste', 'Magic Arrow']) {
    await page.getByRole('button', { name }).first().tap()
    await page.getByRole('heading', { name }).waitFor()
  }
  await closePanel(journey, 'town')
}

const holds = (state, garrison, hero) =>
  isDeepStrictEqual(armyOf(state, 'Garnison'), garrison) &&
  isDeepStrictEqual(armyOf(state, 'Christian'), hero)

async function useGarrison(journey) {
  const { page, engine } = journey
  const pikemen = ['Pikeman', 20]
  const griffins = ['Griffin', 3]
  await readyForOrders(journey, 'Back')
  await chooseAction(journey, 'Armies')
  await page
    .getByRole('button', {
      name: /^Christian, slot \d : Griffin, 3 creatures$/u,
    })
    .tap()
  await page.getByRole('button', { name: /^Garrison, slot 1 : empty$/u }).tap()
  await engine.until(
    (state) => holds(state, [griffins], [pikemen]),
    'The griffins leave the hero for the garrison',
  )
  await page
    .getByRole('button', { name: 'Transfer all: Garrison → Christian' })
    .tap()
  await engine.until(
    (state) => holds(state, [], [pikemen, griffins]),
    'The griffins return to the hero',
  )
  await closePanel(journey, 'town')
}

async function leaveTown(journey) {
  await readyForOrders(journey, 'Back')
  await chooseAction(journey, 'Back')
  await journey.engine.until(
    ({ mode, heroes }) => mode === 'map' && heroes?.[0].hasSpellbook,
    'The hero carries the paid spell book',
  )
}

await playServices(
  {
    name: '000 - Hero growth',
    option: 'Hero companions',
    viewport: { width: 390, height: 844 },
    objects: [
      placeHero('christian', [8, 11], {
        experience: 0,
        army: troops(['pikeman', 20], ['archer', 10], ['griffin', 4]),
        artifacts: {
          backpack: [
            'core:swordOfHellfire',
            'core:helmOfHeavenlyEnlightenment',
          ],
        },
      }),
      placeHero('edric', [9, 11], {
        experience: 0,
        army: troops(['pikeman', 5]),
      }),
      placeTown(
        ['villageHall', 'tavern', 'fort', 'mageGuild1'],
        ['magicArrow', 'haste'],
      ),
      place(
        'learningStone',
        'core:learningStone',
        [8, 14],
        {},
        {
          animation: 'AVSgzbo0',
        },
      ),
    ],
  },
  async (journey) => {
    await stowSword(journey, await equipSword(journey))
    await chooseCompanion(journey)
    await meetEdric(journey)
    await learnSkill(journey)
    await closePanel(journey, 'map')
    await readMageGuild(journey)
    await useGarrison(journey)
    await leaveTown(journey)
    console.log(
      'PASS hero growth: worn artefact, companion, hero exchange, level skill, mage guild and garrison',
    )
  },
)
