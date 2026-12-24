import { userEvent, waitFor, within } from 'storybook/test'
import { expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import {
  controlNetworkLimits,
  passLimits,
  reachLimit,
} from './network-limit-fixture.mjs'
import { lobby, mountOptions } from './wog-options-dom-fixture.mjs'

const choiceNames = { '-1': /^(?:Map|Carte)$/u, 1: /^(?:On|Oui)$/u }
const user = userEvent.setup()
const rule = (view, name) =>
  within(view.form()).getByText(name, { selector: 'legend' }).parentElement
const missingRule = (view, name) =>
  within(view.form()).queryByText(name, { selector: 'legend' })
const choice = (view, name, value) =>
  within(rule(view, name)).getByLabelText(choiceNames[value] ?? value)
const choose = (view, name, value) => user.click(choice(view, name, value))
const modeRule = 'Map rule selection'
const redrawnUnchecked = (radio) =>
  waitFor(() =>
    expect(radio.parentElement.classList.contains('Mui-checked')).toBe(false),
  )
const openOptions = (view) =>
  user.click(within(view.menu).getByRole('button', { name: 'Options WoG' }))
const status = (view) =>
  within(view.form()).getByRole('status', { hidden: true }).textContent
const ruleCount = (view) =>
  within(view.form()).getAllByRole('radiogroup', { hidden: true }).length

it('mounts options only while an editable lobby offers enough rules', async () => {
  const view = mountOptions()
  view.options.observe({ mode: 'map' })
  view.options.update({ mode: 'map' })
  view.options.update(lobby([1, 0]))
  view.options.update(lobby(null))
  view.options.update(lobby([1, 0, 1, 0, 1, 0], { wogOptionsEditable: false }))
  expect(view.form()).toBeNull()
  view.options.update(lobby())
  expect(view.form().hidden).toBe(false)
  await openOptions(view)
  expect(ruleCount(view)).toBe(6)
  expect(choice(view, 'Commanders', 1).checked).toBe(true)
  expect(choice(view, 'WoG map replacements', -1).checked).toBe(true)
  expect(status(view)).toBe('Options up to date.')
  expect(view.form().getAttribute('aria-busy')).toBe('false')
  const originalForm = view.form()
  view.options.update({ mode: 'map' })
  expect(view.form()).toBeNull()
  view.options.update({ mode: 'map' })
  view.options.update(lobby())
  expect(view.form()).not.toBe(originalForm)
  const choices = Array(92).fill(-1)
  const firstOption = choice(view, 'Commanders', 1)
  view.options.update(lobby(choices))
  expect(choice(view, 'Commanders', 1)).toBe(firstOption)
  expect(choice(view, 'Depleting mines', 1).dataset.wogOption).toBe('81')
  const modes = rule(view, modeRule)
  expect(within(modes).getAllByRole('radio', { hidden: true })).toHaveLength(7)
  await openOptions(view)
  await choose(view, modeRule, 'Two from selection')
  expect(view.command).toHaveBeenLastCalledWith(109, 73, 4)
  view.options.observe(lobby(choices.with(73, 4)))
  view.options.update(lobby(choices.with(73, 4)))
  expect(choice(view, modeRule, 'Two from selection').checked).toBe(true)
  view.options.update(lobby())
  expect(ruleCount(view)).toBe(6)
  expect(choice(view, 'Commanders', 1)).toBe(firstOption)
  expect(missingRule(view, modeRule)).toBeNull()
})

it('applies a rule, waits for the engine and confirms it', async () => {
  const view = mountOptions()
  view.options.update(lobby())
  await openOptions(view)
  await choose(view, 'Troop experience', 1)
  expect(view.command).toHaveBeenCalledWith(109, 1, 1)
  expect(view.onChange).toHaveBeenCalledOnce()
  expect(view.options.pending).toBe(true)
  await choose(view, 'WoG map replacements', 'Off')
  expect(view.command).toHaveBeenCalledOnce()
  view.options.update(lobby())
  expect(choice(view, 'Troop experience', 1).checked).toBe(true)
  expect(choice(view, 'Troop experience', 1).disabled).toBe(true)
  expect(status(view)).toBe('Applying setting…')
  expect(view.form().getAttribute('aria-busy')).toBe('true')
  view.options.observe(lobby())
  expect(view.options.pending).toBe(true)
  view.options.observe(lobby([1, 1, -1, 1, 0, 1]))
  expect(view.options.pending).toBe(false)
  view.options.update(lobby([1, 1, -1, 1, 0, 1]))
  expect(choice(view, 'Troop experience', 1).disabled).toBe(false)
  const stray = document.createElement('input')
  view.form().append(stray)
  await user.type(stray, 'note')
  await user.tab()
  view.options.update(
    lobby(undefined, { lobbyReady: false, wogOptions: [1, 1, -1, 1, 0, 1] }),
  )
  await choose(view, 'Commanders', 'Off')
  expect(view.command).toHaveBeenCalledOnce()
  view.options.update(lobby([1, 1, -1, 1, 0, 1]), true)
  expect(choice(view, 'Commanders', 1).disabled).toBe(true)
})

it('offers the three machine skills independently in French and English', async () => {
  const view = mountOptions()
  const choices = Array(35).fill(-1)
  const expected = [
    ['Enhanced First Aid', 'Premiers secours améliorés'],
    ['Enhanced Artillery', 'Artillerie améliorée'],
    ['Enhanced war machines II', 'Machines de guerre améliorées II'],
  ]

  for (const [language, column] of [
    ['en', 0],
    ['fr', 1],
  ]) {
    localeSession.language = language
    view.options.update(lobby(choices))
    if (column === 0) await openOptions(view)
    for (const [offset, captions] of expected.entries()) {
      const index = 32 + offset
      const caption = captions[column]
      expect(choice(view, caption, -1).checked).toBe(true)
      await choose(view, caption, 1)
      expect(view.command).toHaveBeenLastCalledWith(109, index, 1)
      const acknowledged = [...choices]
      acknowledged[index] = 1
      view.options.observe(lobby(acknowledged))
      view.options.update(lobby(choices))
    }
  }
})

it('offers the companion only when the engine supports that choice', async () => {
  const view = mountOptions()
  view.options.update(lobby(Array(35).fill(-1)))
  expect(missingRule(view, 'Hero companions')).toBeNull()
  view.options.update(lobby(Array(36).fill(-1)))
  expect(rule(view, 'Hero companions')).toBeTruthy()
  localeSession.language = 'fr'
  view.options.update(lobby(Array(36).fill(-1)))
  await openOptions(view)
  expect(rule(view, 'Compagnons des héros').hidden).toBe(false)
  await choose(view, 'Compagnons des héros', 1)
  expect(view.command).toHaveBeenLastCalledWith(109, 35, 1)
})

it('offers spell training separately from Advanced Classes promotions', async () => {
  const view = mountOptions()
  view.options.update(lobby(Array(72).fill(-1)))
  expect(ruleCount(view)).toBe(72)
  expect(missingRule(view, 'Spell training')).toBeNull()
  localeSession.language = 'fr'
  view.options.update(lobby(Array(73).fill(-1)))
  await openOptions(view)
  expect(rule(view, 'Entraînement des sorts').hidden).toBe(false)
  expect(choice(view, 'Entraînement des sorts', -1).checked).toBe(true)
  await choose(view, 'Entraînement des sorts', 1)
  expect(view.command).toHaveBeenLastCalledWith(109, 72, 1)
  expect(choice(view, 'Promotions d’Advanced Classes', -1).checked).toBe(true)
})

it('offers purchasable machine levels as an independent engine option', async () => {
  const view = mountOptions()
  view.options.update(lobby(Array(36).fill(-1)))
  expect(ruleCount(view)).toBe(36)
  expect(missingRule(view, 'War machine upgrades')).toBeNull()
  localeSession.language = 'fr'
  view.options.update(lobby(Array(37).fill(-1)))
  await openOptions(view)
  expect(rule(view, 'Niveaux des machines de guerre').hidden).toBe(false)
  await choose(view, 'Niveaux des machines de guerre', 1)
  expect(view.command).toHaveBeenLastCalledWith(109, 36, 1)
})

it('offers the adventure rules only when supported by the engine', async () => {
  const view = mountOptions()
  const labels = [
    'Héros au niveau 5 au départ',
    'Survie sans ville',
    'Ralliement payant des neutres',
    'Groupes neutres plus nombreux',
    'Expérience des groupes neutres',
    'Combats prolongés',
    'Améliorations universelles des créatures',
    'Résurrection au sanctuaire',
    'Banque de prêts',
    'Améliorations de ville',
    'Premiers secours II',
    'Machines de guerre',
    'Plusieurs exemplaires de machines de guerre',
    'Commandants et huttes de sorcière',
  ]
  localeSession.language = 'fr'
  for (const [offset, label] of labels.entries()) {
    const index = 37 + offset
    view.options.update(lobby(Array(index).fill(-1)))
    expect(missingRule(view, label)).toBeNull()
    if (offset === 0) await openOptions(view)
    view.options.update(lobby(Array(index + 1).fill(-1)))
    await choose(view, label, 1)
    expect(view.command).toHaveBeenLastCalledWith(109, index, 1)
    const acknowledged = Array(index + 1).fill(-1)
    acknowledged[index] = 1
    view.options.observe(lobby(acknowledged))
  }
})

it('reports an unconfirmed rule after ten seconds, in French', async () => {
  const limits = controlNetworkLimits()
  localeSession.language = 'fr'
  const view = mountOptions()
  view.options.update(lobby())
  await openOptions(view)
  expect(choice(view, 'Commandants', 'Carte')).toBeTruthy()
  expect(status(view)).toBe('Options à jour.')
  await choose(view, 'Deux constructions par jour', 'Non')
  view.options.update(lobby())
  expect(status(view)).toBe('Application du réglage…')
  await reachLimit(limits, 10000)
  expect(view.onChange).toHaveBeenCalledTimes(2)
  view.options.update(lobby())
  expect(status(view)).toBe('Réglage non confirmé. Réessaie.')
  localeSession.language = 'en'
  await redrawnUnchecked(choice(view, 'Deux constructions par jour', 'Non'))
  await choose(view, 'Deux constructions par jour', 'Non')
  await reachLimit(limits, 10000)
  view.options.update(lobby())
  expect(status(view)).toBe('Setting was not confirmed. Please retry.')
  expect(rule(view, 'Commanders')).toBeTruthy()
  view.options.observe({ mode: 'map' })
  expect(view.form()).toBeTruthy()
  view.options.update({ mode: 'map' })
  expect(view.form()).toBeNull()
  view.options.update(lobby())
  expect(
    within(view.menu).getAllByRole('button', { name: 'Options WoG' }),
  ).toHaveLength(1)
})

it('offers the enhanced secondary skills separately in English and French', async () => {
  const view = mountOptions()
  const choices = Array(69).fill(-1)
  const expected = [
    ['Enhanced Sorcery', 'Sorcellerie améliorée'],
    ['Enhanced Armorer', 'Armurerie améliorée'],
    ['Enhanced Learning', 'Apprentissage amélioré'],
    ['Enhanced Navigation', 'Navigation améliorée'],
    ['Enhanced Pathfinding', 'Orientation améliorée'],
    ['Enhanced Estates', 'Revenus améliorés'],
    ['Enhanced Scholar', 'Érudition améliorée'],
    ['Enhanced Luck', 'Chance améliorée'],
    ['Enhanced Mysticism', 'Mysticisme amélioré'],
    ['Enhanced Resistance', 'Résistance améliorée'],
    ['Enhanced Eagle Eye', 'Œil d’aigle amélioré'],
    ['Enhanced Scouting', 'Reconnaissance améliorée'],
  ]

  view.options.update(lobby(Array(60).fill(-1)))
  expect(ruleCount(view)).toBe(60)
  expect(missingRule(view, 'Enhanced Learning')).toBeTruthy()
  expect(missingRule(view, 'Enhanced Navigation')).toBeNull()
  for (const [language, column] of [
    ['en', 0],
    ['fr', 1],
  ]) {
    localeSession.language = language
    view.options.update(lobby(choices))
    for (const [offset, captions] of expected.entries()) {
      const caption = captions[column]
      expect(rule(view, caption).hidden).toBe(false)
      expect(choice(view, caption, -1).dataset.wogOption).toBe(
        String(57 + offset),
      )
    }
  }

  await openOptions(view)
  await choose(view, 'Reconnaissance améliorée', 1)
  expect(view.command).toHaveBeenLastCalledWith(109, 68, 1)
  const acknowledged = [...choices]
  acknowledged[68] = 1
  view.options.observe(lobby(acknowledged))
  view.options.update(lobby(acknowledged))
  expect(choice(view, 'Reconnaissance améliorée', 1).checked).toBe(true)
  expect(choice(view, 'Œil d’aigle amélioré', -1).checked).toBe(true)
})

it('forgets the ten second limit once the engine confirms or the lobby closes', async () => {
  const limits = controlNetworkLimits()
  const view = mountOptions()
  view.options.update(lobby())
  await openOptions(view)
  await choose(view, 'Troop experience', 1)
  const confirmed = lobby([1, 1, -1, 1, 0, 1])
  view.options.observe(confirmed)
  view.options.update(confirmed)
  await passLimits(limits)
  expect(view.onChange).toHaveBeenCalledOnce()
  expect(view.options.pending).toBe(false)
  expect(status(view)).toBe('Options up to date.')
  await choose(view, 'Commanders', 'Off')
  view.options.observe({ mode: 'map' })
  expect(view.options.pending).toBe(false)
  await passLimits(limits)
  expect(view.onChange).toHaveBeenCalledTimes(2)
  view.options.update(confirmed)
  expect(status(view)).toBe('Options up to date.')
})
