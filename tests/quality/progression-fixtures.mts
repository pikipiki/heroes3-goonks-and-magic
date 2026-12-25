import type {
  ProgressionChoice,
  ProgressionState,
} from '../../src/browser/engine/progression-schema.mts'
import type { ProgressionDialog } from '../../src/browser/progression-choices.mts'

const WINDOW_TOKEN = 5

export const VITALITY: ProgressionChoice = {
  label: 'Alpha\nVitality\n3000 gold',
  familyId: 1,
  familyName: 'Alpha',
  selectable: true,
  selected: true,
}

export const POWER: ProgressionChoice = {
  label: 'Beta\nPower\n3000 gold',
  familyId: 2,
  familyName: 'Beta',
  selectable: true,
  selected: false,
}

export const WARD: ProgressionChoice = {
  label: 'Beta\nWard\n3000 gold',
  familyId: 2,
  familyName: 'Beta',
  selectable: false,
  selected: false,
}

export const BANNER: ProgressionChoice = {
  label: 'Assault & <Banner>',
  icon: 4,
  selectable: true,
  selected: false,
}

export const FIGHTER: ProgressionChoice = {
  label: 'Fighter',
  selectable: true,
  selected: true,
  career: {
    role: 1,
    stats: [{ key: 'defense', amount: -30 }],
    growth: ['damage'],
  },
}

export function towerOf(
  extra: Partial<ProgressionState> = {},
): ProgressionState {
  return {
    progression: 'tower',
    queryId: 9,
    title: 'Fallback',
    visitedObject: 'Emerald <Tower>',
    lines: ['Rule 1', 'or', 'Rule 2'],
    choices: [VITALITY, POWER, WARD],
    ...extra,
  }
}

export function selecting(
  { choices, ...dialog }: ProgressionState,
  chosen: number,
): ProgressionState {
  return {
    ...dialog,
    choices: choices.map((choice, index) => ({
      ...choice,
      selected: index === chosen,
    })),
  }
}

export function dialogOf(
  dialogPresentation: ProgressionState,
  windowToken = WINDOW_TOKEN,
): ProgressionDialog {
  return { mode: 'dialog', windowToken, dialogPresentation }
}
