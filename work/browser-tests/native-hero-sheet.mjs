import assert from 'node:assert/strict'
import {
  chooseAction,
  closePanel,
  countDistinctFrames,
} from './native-journey.mjs'

const wornSlots = 14

const phrases = {
  en: {
    army: 'Troops',
    sections: {
      army: /^Army/,
      equipment: /^Equipment$/,
      backpack: /^Backpack/,
    },
    section: 'Hero sheet section',
    move: 'Move',
    confirm: 'Confirm',
    free: /^Backpack \d+: Empty$/,
    details: /Details$/,
    animated: 'Animated',
  },
  fr: {
    army: 'Troupes',
    sections: {
      army: /^Armée/,
      equipment: /^Équipement$/,
      backpack: /^Sac/,
    },
    section: 'Rubrique de la fiche du héros',
    move: 'Déplacer',
    confirm: 'Valider',
    free: /^Sac à dos \d+: Libre$/,
    details: /Fiche$/,
    animated: 'Animation de',
  },
}

export async function openHeroSheet(journey, language) {
  await chooseAction(journey, phrases[language].army)
  return journey.engine.until(
    ({ mode, heroWindow }) =>
      mode === 'hero' && heroWindow?.slots.length === 19,
    'The engine opens the hero sheet',
  )
}

export async function selectHeroSection({ page }, language, section) {
  const words = phrases[language]
  await page.getByRole('combobox', { name: words.section }).tap()
  const choice = page.getByRole('option', { name: words.sections[section] })
  await choice.tap()
  await choice.waitFor({ state: 'detached' })
}

async function stowArtifact(journey, language, { name }) {
  const { page, engine } = journey
  const words = phrases[language]
  await selectHeroSection(journey, language, 'equipment')
  await page.getByRole('button', { name: `: ${name}` }).tap()
  await page.getByRole('button', { name: words.move, exact: true }).tap()
  await engine.until(
    ({ heroWindow }) => heroWindow?.picked?.name === name,
    `The engine lifts ${name}`,
  )
  await selectHeroSection(journey, language, 'backpack')
  await page.getByRole('button', { name: words.free }).tap()
  await page.getByRole('button', { name: words.confirm }).tap()
  await engine.until(
    ({ heroWindow }) =>
      !heroWindow?.picked &&
      heroWindow.backpack.some((item) => item.name === name),
    `The engine stows ${name}`,
  )
}

export async function stowWornArtifacts(journey, language) {
  const { heroWindow } = await openHeroSheet(journey, language)
  const worn = heroWindow.slots.filter(
    ({ slot, name }) => slot < wornSlots && name,
  )
  for (const item of worn) await stowArtifact(journey, language, item)
  const { equipment } = await closePanel(journey, 'map')
  assert.deepEqual(
    equipment.filter(({ slot }) => slot < wornSlots),
    [],
    'The random starting artifact is stowed so it adds no luck',
  )
}

export const troopSlot = ({ page }, { name, count }, pressed) =>
  page
    .getByRole('button', { pressed })
    .filter({ has: page.getByText(name, { exact: true }) })
    .filter({ has: page.getByText(`× ${count}`, { exact: true }) })
    .first()

export async function selectTroop(journey, troop) {
  const slot = troopSlot(journey, troop)
  await slot.waitFor()
  if ((await slot.getAttribute('aria-pressed')) !== 'true')
    await slot.getByText(troop.name).tap()
  await troopSlot(journey, troop, true).waitFor()
}

export async function releaseTroop(journey, troop) {
  await troopSlot(journey, troop, true).getByText(troop.name).tap()
  await troopSlot(journey, troop, false).waitFor()
}

export async function openTroopDetails({ page, engine }, language, troop) {
  await page.getByRole('button', { name: phrases[language].details }).tap()
  return engine.until(
    ({ mode, creatureUnit }) =>
      mode === 'creature' &&
      creatureUnit?.id === troop.id &&
      creatureUnit.count === troop.count,
    `The engine describes ${troop.name}`,
  )
}

export async function assertAnimatedTroop({ page }, language, { name }) {
  const preview = page.getByLabel(`${phrases[language].animated} ${name}`, {
    exact: true,
  })
  await preview.waitFor()
  const frames = await countDistinctFrames(preview, 3)
  assert(frames > 2, `${name} animates on its sheet`)
}

const bookNames = {
  en: { button: /^Spellbook: /, dialog: 'Spellbook' },
  fr: { button: /^Livre de sorts : /, dialog: 'Livre de sorts' },
}

export async function openSpellbook(journey, language) {
  const { page, engine } = journey
  await openHeroSheet(journey, language)
  await selectHeroSection(journey, language, 'equipment')
  await page.getByRole('button', { name: bookNames[language].button }).tap()
  const { spellbook } = await engine.untilMode('spellbook')
  await page.getByRole('dialog', { name: bookNames[language].dialog }).waitFor()
  return spellbook
}
