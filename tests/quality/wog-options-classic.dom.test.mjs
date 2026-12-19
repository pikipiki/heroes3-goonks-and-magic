import { expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { lobby, mountOptions } from './wog-options-dom-fixture.mjs'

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
    for (const [offset, captions] of labels.entries()) {
      const field = view.input(78 + offset, -1).closest('fieldset')
      expect(field.querySelector('legend').textContent).toBe(captions[column])
      expect(field.querySelector('input:checked').value).toBe('-1')
    }
    const help = (index) =>
      view.input(index, -1).closest('fieldset').querySelector('.lobby-help')
        .textContent
    expect(help(89)).toContain(
      language === 'fr' ? 'Archers à l’arbalète' : 'Crossbowmen',
    )
    expect(help(90)).toContain(
      language === 'fr' ? 'contre-espionnage' : 'counter-espionage',
    )
  }
})
