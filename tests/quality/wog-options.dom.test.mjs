import { expect, it, vi } from 'vitest'
import { screen, userEvent, within } from 'storybook/test'
import { localeSession } from '../../web/locale-state.mjs'
import { lobby, mountOptions } from './wog-options-dom-fixture.mjs'

it('mounts options only while an editable lobby offers enough rules', () => {
  const view = mountOptions()
  view.options.observe({ mode: 'map' })
  view.options.update({ mode: 'map' })
  view.options.update(lobby([1, 0]))
  view.options.update(lobby(null))
  view.options.update(lobby([1, 0, 1, 0, 1, 0], { wogOptionsEditable: false }))
  expect(view.form()).toBeNull()
  view.options.update(lobby())
  expect(view.form().hidden).toBe(false)
  expect(
    view.form().querySelector('[data-ui-accordion-label]').textContent,
  ).toBe('Options WoG')
  expect(view.form().querySelectorAll('fieldset')).toHaveLength(6)
  expect(view.form().querySelector('legend').textContent).toBe('Commanders')
  expect(view.input(0, 1).checked).toBe(true)
  expect(view.input(2, -1).checked).toBe(true)
  expect(view.form().querySelector('[role=status]').textContent).toBe(
    'Options up to date.',
  )
  expect(view.form().getAttribute('aria-busy')).toBe('false')
  const originalForm = view.form()
  view.options.update({ mode: 'map' })
  expect(view.form()).toBeNull()
  view.options.update({ mode: 'map' })
  view.options.update(lobby())
  expect(view.form()).not.toBe(originalForm)
  const choices = Array(92).fill(-1)
  const firstOption = view.input(0, 1)
  view.options.update(lobby(choices))
  expect(view.input(0, 1)).toBe(firstOption)
  expect(
    view.input(81, 1).closest('fieldset').querySelector('legend').textContent,
  ).toBe('Depleting mines')
  expect(
    view.input(73, 4).closest('fieldset').querySelectorAll('input'),
  ).toHaveLength(7)
  view.choose(73, 4)
  expect(view.command).toHaveBeenLastCalledWith(109, 73, 4)
  view.options.observe(lobby(choices.with(73, 4)))
  view.options.update(lobby(choices.with(73, 4)))
  expect(view.input(73, 4).checked).toBe(true)
  view.options.update(lobby())
  expect(view.form().querySelectorAll('fieldset')).toHaveLength(6)
  expect(view.input(0, 1)).toBe(firstOption)
  expect(view.input(73, 4)).toBeNull()
})

it('applies a rule, waits for the engine and confirms it', () => {
  const view = mountOptions()
  view.options.update(lobby())
  view.choose(1, 1)
  expect(view.command).toHaveBeenCalledWith(109, 1, 1)
  expect(view.onChange).toHaveBeenCalledOnce()
  expect(view.options.pending).toBe(true)
  view.choose(2, 0)
  expect(view.command).toHaveBeenCalledOnce()
  view.options.update(lobby())
  expect(view.input(1, 1).checked).toBe(true)
  expect(view.input(1, 1).disabled).toBe(true)
  expect(view.form().querySelector('[role=status]').textContent).toBe(
    'Applying setting…',
  )
  expect(view.form().getAttribute('aria-busy')).toBe('true')
  view.options.observe(lobby())
  expect(view.options.pending).toBe(true)
  view.options.observe(lobby([1, 1, -1, 1, 0, 1]))
  expect(view.options.pending).toBe(false)
  view.options.update(lobby([1, 1, -1, 1, 0, 1]))
  expect(view.input(1, 1).disabled).toBe(false)
  const stray = document.createElement('input')
  view.form().append(stray)
  stray.dispatchEvent(new Event('change', { bubbles: true }))
  view.options.update(
    lobby(undefined, { lobbyReady: false, wogOptions: [1, 1, -1, 1, 0, 1] }),
  )
  view.input(0, 1).dispatchEvent(new Event('change', { bubbles: true }))
  expect(view.command).toHaveBeenCalledOnce()
  view.options.update(lobby([1, 1, -1, 1, 0, 1]), true)
  expect(view.input(0, 1).disabled).toBe(true)
})

it('offers the three machine skills independently in French and English', () => {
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
    for (const [offset, captions] of expected.entries()) {
      const index = 32 + offset
      expect(view.input(index, -1).checked).toBe(true)
      expect(
        view.input(index, -1).closest('fieldset').querySelector('legend')
          .textContent,
      ).toBe(captions[column])
      view.choose(index, 1)
      expect(view.command).toHaveBeenLastCalledWith(109, index, 1)
      const acknowledged = [...choices]
      acknowledged[index] = 1
      view.options.observe(lobby(acknowledged))
      view.options.update(lobby(choices))
    }
  }
})

it('offers the companion only when the engine supports that choice', () => {
  const view = mountOptions()
  view.options.update(lobby(Array(35).fill(-1)))
  expect(view.input(35, 1)).toBeNull()
  view.options.update(lobby(Array(36).fill(-1)))
  expect(
    view.input(35, 1).closest('fieldset').querySelector('legend').textContent,
  ).toBe('Hero companions')
  localeSession.language = 'fr'
  view.options.update(lobby(Array(36).fill(-1)))
  const option = view.input(35, 1)
  expect(option.closest('fieldset').hidden).toBe(false)
  expect(option.closest('fieldset').querySelector('legend').textContent).toBe(
    'Compagnons des héros',
  )
  view.choose(35, 1)
  expect(view.command).toHaveBeenLastCalledWith(109, 35, 1)
})

it('offers spell training separately from Advanced Classes promotions', () => {
  const view = mountOptions()
  view.options.update(lobby(Array(72).fill(-1)))
  expect(view.input(72, 1)).toBeNull()
  localeSession.language = 'fr'
  view.options.update(lobby(Array(73).fill(-1)))
  const option = view.input(72, 1)
  expect(option.closest('fieldset').hidden).toBe(false)
  expect(option.closest('fieldset').querySelector('legend').textContent).toBe(
    'Entraînement des sorts',
  )
  expect(view.input(72, -1).checked).toBe(true)
  view.choose(72, 1)
  expect(view.command).toHaveBeenLastCalledWith(109, 72, 1)
  expect(view.input(71, -1).checked).toBe(true)
})

it('offers purchasable machine levels as an independent engine option', () => {
  const view = mountOptions()
  view.options.update(lobby(Array(36).fill(-1)))
  expect(view.input(36, 1)).toBeNull()
  localeSession.language = 'fr'
  view.options.update(lobby(Array(37).fill(-1)))
  const option = view.input(36, 1)
  expect(option.closest('fieldset').hidden).toBe(false)
  expect(option.closest('fieldset').querySelector('legend').textContent).toBe(
    'Niveaux des machines de guerre',
  )
  view.choose(36, 1)
  expect(view.command).toHaveBeenLastCalledWith(109, 36, 1)
})

it('offers the adventure rules only when supported by the engine', () => {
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
    expect(view.input(index, 1)).toBeNull()
    view.options.update(lobby(Array(index + 1).fill(-1)))
    const field = view.input(index, 1).closest('fieldset')
    expect(field.querySelector('legend').textContent).toBe(label)
    view.choose(index, 1)
    expect(view.command).toHaveBeenLastCalledWith(109, index, 1)
    const acknowledged = Array(index + 1).fill(-1)
    acknowledged[index] = 1
    view.options.observe(lobby(acknowledged))
  }
})

it('reports an unconfirmed rule after ten seconds, in French', () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  localeSession.language = 'fr'
  const view = mountOptions()
  view.options.update(lobby())
  expect(view.form().querySelector('legend').textContent).toBe('Commandants')
  expect(view.form().querySelector('.ui-radio-label').textContent).toBe('Carte')
  expect(view.form().querySelector('[role=status]').textContent).toBe(
    'Options à jour.',
  )
  view.choose(3, 0)
  view.options.update(lobby())
  expect(view.form().querySelector('[role=status]').textContent).toBe(
    'Application du réglage…',
  )
  vi.advanceTimersByTime(10000)
  expect(view.onChange).toHaveBeenCalledTimes(2)
  view.options.update(lobby())
  expect(view.form().querySelector('[role=status]').textContent).toBe(
    'Réglage non confirmé. Réessaie.',
  )
  localeSession.language = 'en'
  view.choose(3, 0)
  vi.advanceTimersByTime(10000)
  view.options.update(lobby())
  expect(view.form().querySelector('[role=status]').textContent).toBe(
    'Setting was not confirmed. Please retry.',
  )
  expect(view.form().querySelector('legend').textContent).toBe('Commanders')
  view.options.observe({ mode: 'map' })
  expect(view.form()).toBeTruthy()
  view.options.update({ mode: 'map' })
  expect(view.form()).toBeNull()
  view.options.update(lobby())
  expect(view.menu.querySelectorAll('.wog-options')).toHaveLength(1)
})

it('preserves a temporary lobby selection and resets it after leaving the lobby', async () => {
  const view = mountOptions()
  const user = userEvent.setup()
  const available = lobby(Array(6).fill(-1))
  const unavailable = { ...available, wogOptionsEditable: false }
  view.options.update(available)
  const firstForm = view.form()
  const following = view.addFollowingSetting()
  const heading = () => screen.getByRole('button', { name: 'Options WoG' })
  await user.click(heading())
  await user.click(
    within(screen.getByRole('group', { name: 'Commanders' })).getByRole(
      'radio',
      { name: 'On', exact: true },
    ),
  )
  expect(view.command).toHaveBeenCalledExactlyOnceWith(109, 0, 1)
  view.options.update(unavailable)
  expect(view.form()).toBeNull()
  expect(view.options.pending).toBe(true)
  view.options.update(available)
  expect(view.form()).not.toBe(firstForm)
  expect(screen.getAllByRole('button')).toEqual([heading(), following])
  expect(heading().getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByRole('status').textContent).toBe('Applying setting…')
  const received = lobby([1, -1, -1, -1, -1, -1])
  view.options.observe(received)
  view.options.update(received)
  expect(view.options.pending).toBe(false)
  expect(screen.getByRole('status').textContent).toBe('Options up to date.')
  view.options.update({ mode: 'map' })
  expect(view.form()).toBeNull()
  view.options.update(available)
  expect(heading().getAttribute('aria-expanded')).toBe('false')
})

it('recreates options after the same preceding panel and after a replaced lobby shell', () => {
  const view = mountOptions()
  const available = lobby(Array(6).fill(-1))
  const preceding = view.addFollowingSetting()
  view.options.update(available)
  view.options.update({ ...available, wogOptionsEditable: false })
  const following = view.addFollowingSetting()
  view.options.update(available)
  const heading = () => screen.getByRole('button', { name: 'Options WoG' })
  expect(screen.getAllByRole('button')).toEqual([
    preceding,
    heading(),
    following,
  ])
  const original = heading()
  view.replaceSettingsShell()
  view.options.update(available)
  expect(heading()).not.toBe(original)
  expect(screen.getAllByRole('button')).toEqual([heading()])
})

it('offers the enhanced secondary skills separately in English and French', () => {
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
  expect(view.input(60, 1)).toBeNull()
  for (const [language, column] of [
    ['en', 0],
    ['fr', 1],
  ]) {
    localeSession.language = language
    view.options.update(lobby(choices))
    for (const [offset, captions] of expected.entries()) {
      const field = view.input(57 + offset, -1).closest('fieldset')
      expect(field.hidden).toBe(false)
      expect(field.querySelector('legend').textContent).toBe(captions[column])
    }
  }

  view.choose(68, 1)
  expect(view.command).toHaveBeenLastCalledWith(109, 68, 1)
  const acknowledged = [...choices]
  acknowledged[68] = 1
  view.options.observe(lobby(acknowledged))
  view.options.update(lobby(acknowledged))
  expect(view.input(68, 1).checked).toBe(true)
  expect(view.input(67, -1).checked).toBe(true)
})
