import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createTranslator } from '../web/i18n.mjs'
import type { Buffer } from 'node:buffer'
declare const JSON: { parse<T>(text: string | Buffer): T }
const catalogue: Record<string, string> = JSON.parse(
  fs.readFileSync(
    new URL('../web/i18n-dictionary.json', import.meta.url),
    'utf8',
  ),
)
const aliases: Record<string, string> = JSON.parse(
  fs.readFileSync(new URL('../web/i18n-aliases.json', import.meta.url), 'utf8'),
)
const translate = createTranslator(catalogue, aliases)

test('English battle labels cover title-case and uppercase screen tags', () => {
  assert.equal(translate('⚔️ Écran d’action'), '⚔️ Action screen')
  assert.equal(translate('🎥 Follow camera', 'fr'), '🎥 Caméra de suivi')
  assert.equal(translate('🎥 Caméra de suivi'), '🎥 Follow camera')
  assert.equal(translate('ÉCRAN D’ACTION'), 'ACTION SCREEN')
  assert.equal(translate('CAMÉRA DE SUIVI'), 'TRACKING CAMERA')
  assert.equal(
    translate(
      'Écran d’action. Touchez une case ou une cible pour préparer une action.',
    ),
    'Action screen. Tap a tile or target to prepare an action.',
  )
})

test('The garrison named by the engine follows the language in every army label', () => {
  assert.equal(translate('Garnison'), 'Garrison')
  assert.equal(
    translate('Garnison, slot 1 : empty'),
    'Garrison, slot 1 : empty',
  )
  assert.equal(translate('All to Garnison'), 'All to Garrison')
  assert.equal(
    translate('Transfer all: Christian → Garnison'),
    'Transfer all: Christian → Garrison',
  )
  assert.equal(translate('Garnison', 'fr'), 'Garnison')
})

test('Live health stats translate short PV labels without rewriting words or identifiers', () => {
  assert.equal(
    translate('Wolf Rider × 6 · 10/10 PV'),
    'Wolf Rider × 6 · 10/10 HP',
  )
  assert.equal(translate('40/40 HP', 'fr'), '40/40 PV')
  assert.equal(translate('Pick a hex or a target'), 'Pick a hex or a target')
  assert.equal(
    translate('HPV / SPV / saved_PV / PV2'),
    'HPV / SPV / saved_PV / PV2',
  )
})

test('Dynamic feedback and hero instructions translate while preserving names and amounts', () => {
  assert.equal(translate('À placer · Ogre Leader'), 'To place · Ogre Leader')
  assert.equal(
    translate('Construction demandée : Goblin Barracks'),
    'Construction requested: Goblin Barracks',
  )
  assert.equal(
    translate('Recrutement confirmé : 12 créatures'),
    'Recruitment confirmed: 12 creatures',
  )
  assert.equal(
    translate(
      'Armée du héros (7 emplacements) : touche une troupe pour la scinder ou voir sa fiche animée.',
    ),
    'Hero army (7 slots): tap a troop to split it or view its animated details.',
  )
})

test('Contextual actions and owned war machines translate in both directions', () => {
  for (const [fr, en] of [
    ['Lancer Résurrection', 'Cast Resurrection'],
    ['Soigner', 'Heal'],
    [
      'Ce héros possède déjà cette machine de guerre.',
      'This hero already owns this war machine.',
    ],
  ]) {
    assert.equal(translate(en, 'fr'), fr)
    assert.equal(translate(fr, 'en'), en)
  }
})

test('Recruitment labels and native creature names are complete in both languages', () => {
  for (const [fr, en] of [
    ['Salle de recrutement', 'Recruitment hall'],
    ['Tout recruter', 'Recruit all'],
    ['Serpent de mer', 'Sea Serpent'],
    ['Léviathan', 'Leviathan'],
    ['Défense', 'Defense'],
    ['Attaque', 'Attack'],
    ['Guilde des mages', 'Mage guild'],
    ['État du bâtiment', 'Building status'],
    ['Catégories', 'Categories'],
    ['Campagne', 'Campaign'],
    ['Nouvelle partie', 'New game'],
  ]) {
    assert.equal(translate(en, 'fr'), fr)
    assert.equal(translate(fr, 'en'), en)
  }
  assert.equal(translate('Recruit 12', 'fr'), 'Recruter 12')
  assert.equal(
    translate('Creatures in stack: 15', 'fr'),
    'Créatures dans la troupe : 15',
  )
})

test('Already localized catalogue entries remain unchanged, including proper names', () => {
  for (const [fr, en] of Object.entries(catalogue)) {
    assert.equal(translate(fr, 'fr'), fr, 'French text: ' + fr)
    assert.equal(translate(en, 'en'), en, 'English text: ' + en)
  }
  assert.equal(
    translate('Picpique, Lancier de cristal × 3', 'en'),
    'Picpique, Crystal Lancer × 3',
  )
  assert.equal(
    translate('Picpique, Crystal Lancer × 3', 'en'),
    'Picpique, Crystal Lancer × 3',
  )
  assert.equal(
    translate('Bienvenue dans Heroes Goonk · 2026', 'fr'),
    'Bienvenue dans Heroes Goonk · 2026',
  )
})

test('English wording variants translate completely and never corrupt localized text', () => {
  for (const [en, fr] of Object.entries(aliases)) {
    const canonical =
      Object.entries(catalogue).find(([, value]) => value === en)?.[0] || fr
    assert.equal(translate(en, 'fr'), canonical, en)
    assert.equal(translate(en, 'en'), en, en)
    assert.equal(translate(fr, 'fr'), fr, fr)
  }
  assert.equal(translate('Recruits in 3 days', 'fr'), 'Recrues dans 3 jours')
  assert.equal(translate('Saved game', 'fr'), 'Partie sauvegardée')
  assert.equal(translate('Partie sauvegardée', 'en'), 'Saved adventure')
  assert.equal(
    translate('3 fantômes restent dans la ruine.', 'en'),
    '3 ghosts remain in the ruins.',
  )
  assert.equal(
    translate('Update ready — reload the page to apply it.', 'fr'),
    'Mise à jour prête — recharge la page pour l’appliquer.',
  )
})

test('Every Goonk creature name and description translates as a complete native text', () => {
  const read: <T>(file: string) => T = (file) =>
    JSON.parse(
      fs.readFileSync(new URL('../mod/goonk/Content/' + file, import.meta.url)),
    )
  const creatures = read<
      Record<string, { name: Record<string, string>; description: string }>
    >('config/creatures.json'),
    french = read<Record<string, string>>('translation/french.json')
  for (const [key, creature] of Object.entries(creatures)) {
    for (const field of ['singular', 'plural']) {
      const fr = french[`creatures.goonk.${key}.name.${field}`]
      assert.equal(translate(fr, 'en'), creature.name[field], key + '.' + field)
      assert.equal(translate(creature.name[field], 'fr'), fr, key + '.' + field)
    }
    const fr = french[`creatures.goonk.${key}.description`]
    assert.equal(
      translate(fr, 'en'),
      creature.description,
      key + '.description',
    )
    assert.equal(
      translate(creature.description, 'fr'),
      fr,
      key + '.description',
    )
  }
})

test('Native classes, creature names and adventure banks follow the selected language', () => {
  for (const [fr, en] of [
    ['Chevalier', 'Knight'],
    ['Magicien', 'Wizard'],
    ['Lancier', 'Pikeman'],
    ['Dépôt des Cyclopes', 'Cyclops Stockpile'],
    ['Ruche de Libellules', 'Dragon Fly Hive'],
  ]) {
    assert.equal(translate(en, 'fr'), fr)
    assert.equal(translate(fr, 'en'), en)
  }
  const mod: { french: { translations: string[] } } = JSON.parse(
    fs.readFileSync(new URL('../mod/goonk/mod.json', import.meta.url)),
  )
  assert(
    mod.french.translations.indexOf('translation/ui-french.json') >
      mod.french.translations.indexOf('translation/h3-french.json'),
  )
})
