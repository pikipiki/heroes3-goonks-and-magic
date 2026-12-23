import { within } from 'storybook/test'
import { expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { lobby, mountOptions } from './wog-options-dom-fixture.mjs'

const settingNamed = (settings, caption) =>
  settings.find(
    (field) =>
      within(field).queryByText(caption, { selector: 'legend' }) !== null,
  )

it('matches classic gameplay lobby indices to their English and French labels', () => {
  const view = mountOptions()
  const choices = Array(92).fill(-1)
  const labels = [
    ['Trained AI heroes', 'Héros de l’IA entraînés'],
    ['AI team resources', 'Ressources partagées entre IA alliées'],
    ['Capture war machines', 'Capture des machines de guerre'],
    ['Depleting mines', 'Mines épuisables'],
    ['Neutral monster artifacts', 'Artefacts des monstres neutres'],
    ['Neutral monster resources', 'Ressources des monstres neutres'],
    ['Market of Time', 'Marché du temps'],
    ['Battle Academy', 'Académie de combat'],
    ['School of Wizardry', 'École de magie'],
    ['Sorcery I: remote visits', 'Sorcellerie I : visites à distance'],
    ['Karmic battles', 'Combats karmiques'],
    ['Piercing shot', 'Tir perforant'],
    ['Scouting III: espionage', 'Reconnaissance III : espionnage'],
    ['Bounty hunting', 'Chasse aux primes'],
  ]
  for (const [language, column] of [
    ['en', 0],
    ['fr', 1],
  ]) {
    localeSession.language = language
    view.options.update(lobby(choices))
    const settings = within(view.menu).getAllByRole('group')
    for (const [offset, captions] of labels.entries()) {
      const field = settingNamed(settings, captions[column])
      const selected = within(field).getByRole('radio', { checked: true })
      expect(selected.value).toBe('-1')
      expect(selected.dataset.wogOption).toBe(String(78 + offset))
    }
    const help = (index) =>
      settingNamed(settings, labels[index - 78][column]).textContent
    expect(help(89)).toContain(
      language === 'fr' ? 'Archers à l’arbalète' : 'Crossbowmen',
    )
    expect(help(90)).toContain(
      language === 'fr' ? 'contre-espionnage' : 'counter-espionage',
    )
  }
})
