import { escapeUI, uiText } from './primitives.mjs'

export interface CommanderChoice {
  readonly skillId?: number | null
  readonly label?: string | null
  readonly inspectable?: boolean
  readonly selectable?: boolean
}

const skills: readonly string[] = [
  'attack',
  'defense',
  'health',
  'damage',
  'speed',
  'magic',
]

export const commanderSkillArt = (skillId: number): string =>
  skills[skillId]
    ? new URL(
        '../h3-theme/commander/' + skills[skillId] + '.svg',
        import.meta.url,
      ).href
    : ''

export function createCommanderSkillIcon(
  skillId: number,
  { size = 20 }: { size?: number } = {},
): HTMLImageElement {
  const img = document.createElement('img')
  img.className = 'commander-skill-icon'
  img.src = commanderSkillArt(skillId)
  img.alt = ''
  img.width = img.height = size

  return img
}

export function commanderChoiceMarkup(
  choices: readonly CommanderChoice[],
  selected: number,
): string {
  const prompt = uiText('Choose a skill', 'Choisir une compétence')

  return `<label class="commander-choice-field"><select data-commander-choice aria-label="${escapeUI(uiText('Commander skill', 'Compétence du commandant'))}">${selected < 0 ? `<option value="" selected disabled>${escapeUI(prompt)}</option>` : ''}${choices.map((choice, index) => `<option value="${index}" data-icon="${escapeUI(commanderSkillArt(choice.skillId ?? index))}" ${index === selected ? 'selected' : ''} ${!choice.inspectable && !choice.selectable ? 'disabled' : ''}>${escapeUI(choice.label || prompt)}</option>`).join('')}</select></label>`
}
