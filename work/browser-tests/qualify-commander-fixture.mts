import '../../tests/quality/commander-measurement.mts'
import type { CommanderLabels } from './qualify-commander-fixture.types.mts'

export const dimensions = [
  { width: 320, height: 568 },
  { width: 1180, height: 820 },
]
export const mimes: Record<string, string> = {
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
}
export const names: Record<string, CommanderLabels> = {
  fr: {
    tree: 'Arbre de spécialisation',
    flying: /^Volante(?: |$)/,
    filter: 'Filtrer les capacités',
    all: 'Toutes les capacités',
    attack: 'Attaque',
    confirm: '✓ Attaquer',
    selected: 'Sélectionnée',
    close: 'Fermer',
    mastery: '0/6 compétences Maître',
    improve: 'Améliorer',
  },
  en: {
    tree: 'Specialization tree',
    flying: /^Flying(?: |$)/,
    filter: 'Filter abilities',
    all: 'All abilities',
    attack: 'Attack',
    confirm: '✓ Attack',
    selected: 'Selected',
    close: 'Close',
    mastery: '0/6 Master skills',
    improve: 'Improve',
  },
}
const skillNames = ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic']
const skills = skillNames.map((name, skillId) => ({
  id: skillId,
  name,
  rank: 1,
  selectable: true,
  description: 'One additional point',
}))
export const setup = {
  mode: 'dialog',
  dialogKind: 'commander-level-up',
  rect: { x: 0, y: 0, w: 800, h: 600 },
  dialogPresentation: {
    title: 'Commander level up',
    unit: {
      name: 'Hierophant',
      attack: 12,
      defense: 10,
      damageMin: 5,
      damageMax: 7,
      health: 60,
      speed: 5,
    },
    choices: skills.map(({ name: label, id: skillId, description }) => ({
      label,
      description,
      selectable: true,
      selected: skillId === 4,
      rect: { x: 200 + skillId * 36, y: 430, w: 32, h: 32 },
    })),
    commanderTree: {
      level: 5,
      selectedSkill: 4,
      masterRank: 4,
      maxRank: 5,
      skills,
      abilities: [
        {
          id: 100,
          name: 'Flying',
          requires: [0, 4],
          description: 'Fly over terrain.',
        },
        {
          id: 101,
          name: 'Arcane Guard',
          requires: [1, 5],
          description: 'Reduce spell damage.',
        },
      ],
    },
  },
}
