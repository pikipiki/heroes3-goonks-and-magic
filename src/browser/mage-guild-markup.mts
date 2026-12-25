import { plainGameText } from './game-text.mjs'
import { spellIconURL } from './spell-icons.mjs'
import { escapeUI } from './ui/material-components.mjs'

export interface NativePoint {
  readonly x: number
  readonly y: number
}

export interface GuildSpell extends NativePoint {
  readonly id: number
  readonly level: number
  readonly name?: string
  readonly description?: string
}

export interface GuildState {
  readonly town?: unknown
  readonly faction?: string
  readonly levels?: number
  readonly built?: number
  readonly spells?: readonly GuildSpell[]
  readonly allSpells?: NativePoint | null
  readonly canResearch?: boolean
}

export type Translator = (french: string, english: string) => string

export const translator =
  (isFrench: boolean): Translator =>
  (french, english) =>
    isFrench ? french : english

const escapeText = (value: unknown) => escapeUI(plainGameText(value))

export const guildLevels = ({ levels, built }: GuildState) => ({
  count: Math.max(1, Number(levels) || 1),
  built: Number(built) || 0,
})

export function guildHeader(
  illustration: string | undefined,
  classic: boolean,
  text: Translator,
) {
  const viewLabel = classic
    ? text('Vue mobile', 'Mobile view')
    : text('Vue classique', 'Classic view')

  return `<header>${illustration ? `<img class="mage-guild-title-art" src="${escapeText(illustration)}" alt="">` : ''}<h2>${text('Tour de magie', 'Mage Guild')}</h2><button type="button" data-guild-view>${viewLabel}</button>
      <button type="button" data-guild-close aria-label="${text('Fermer', 'Close')}">✕</button></header>`
}

export function guildShell(
  header: string,
  count: number,
  level: number,
  text: Translator,
) {
  const levelLabel = text('Niveau', 'Level')
  const options = Array.from({ length: count }, (_shelf, index) => {
    const number = index + 1

    return `<option value="${number}" ${number === level ? 'selected' : ''}>${levelLabel} ${number}</option>`
  })

  return `${header}
        <div class="mage-guild-level-field" translate="no"><select data-guild-level-select aria-label="${text('Niveau de magie', 'Spell level')}">${options.join('')}</select></div>
        <div class="mage-guild-library"><section class="mage-guild-shelf"></section></div>`
}

function emptyShelfText(guild: GuildState, level: number, text: Translator) {
  if (level <= guildLevels(guild).built)
    return text('Aucun sort à ce niveau.', 'No spells at this level.')

  return level <= Number(guild.levels)
    ? text(
        'Construis ce niveau de la guilde pour découvrir ses sorts.',
        'Build this guild level to discover its spells.',
      )
    : text(
        'Cette faction ne peut pas construire ce niveau.',
        'This faction cannot build this guild level.',
      )
}

const spellMarkup = (spell: GuildSpell, selected: GuildSpell) =>
  `<button type="button" data-guild-spell="${spell.id}" aria-pressed="${spell.id === selected.id}">
                  <img src="${spellIconURL(spell.id)}" alt=""><span>${escapeText(spell.name)}</span></button>`

function detailMarkup(
  { canResearch }: GuildState,
  selected: GuildSpell,
  text: Translator,
) {
  const action =
    canResearch || !selected.description
      ? `<button type="button" data-guild-inspect="${selected.id}">
                  ${canResearch ? text('Rechercher', 'Research') : text('Voir le sort', 'View spell')}</button>`
      : ''

  return `<div class="mage-guild-detail" aria-live="polite"><h4>${escapeText(selected.name)}</h4>
                ${selected.description ? `<p>${escapeText(selected.description)}</p>` : ''}
                ${action}
              </div>`
}

export function guildShelf(
  guild: GuildState,
  level: number,
  selectedId: number | undefined,
  text: Translator,
) {
  if (guild.allSpells)
    return `
          <div class="mage-guild-empty"><button type="button" data-guild-all>${text('Tous les sorts', 'All spells')}</button></div>
`

  const spells = (guild.spells || []).filter((spell) => spell.level === level)
  const selected = spells.find((spell) => spell.id === selectedId) || spells[0]
  if (!selected)
    return `
          <p class="mage-guild-empty">${emptyShelfText(guild, level, text)}</p>
`

  return `
          <div class="mage-guild-archive">
              <div class="mage-guild-spells">
                ${spells.map((spell) => spellMarkup(spell, selected)).join('')}
              </div>
              ${detailMarkup(guild, selected, text)}
            </div>
`
}
