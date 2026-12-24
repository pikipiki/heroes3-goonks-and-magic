import { plainGameText } from './game-text.mjs'
import { spellIconURL } from './spell-icons.mjs'
import { escapeUI } from './ui/material-components.mjs'
export const translator = (isFrench) => (french, english) =>
  isFrench ? french : english
const escapeText = (value) => escapeUI(plainGameText(value))
export const guildLevels = ({ levels, built }) => ({
  count: Math.max(1, Number(levels) || 1),
  built: Number(built) || 0,
})
export function guildHeader(illustration, classic, text) {
  const viewLabel = classic
    ? text('Vue mobile', 'Mobile view')
    : text('Vue classique', 'Classic view')
  return `<header>${illustration ? `<img class="mage-guild-title-art" src="${escapeText(illustration)}" alt="">` : ''}<h2>${text('Tour de magie', 'Mage Guild')}</h2><button type="button" data-guild-view>${viewLabel}</button>
      <button type="button" data-guild-close aria-label="${text('Fermer', 'Close')}">✕</button></header>`
}
export function guildShell(header, count, level, text) {
  const levelLabel = text('Niveau', 'Level')
  const options = Array.from({ length: count }, (_shelf, index) => {
    const number = index + 1
    return `<option value="${number}" ${number === level ? 'selected' : ''}>${levelLabel} ${number}</option>`
  })
  return `${header}
        <div class="mage-guild-level-field" translate="no"><select data-guild-level-select aria-label="${text('Niveau de magie', 'Spell level')}">${options.join('')}</select></div>
        <div class="mage-guild-library"><section class="mage-guild-shelf"></section></div>`
}
function emptyShelfText(guild, level, text) {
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
const spellMarkup = (
  spell,
  selected,
) => `<button type="button" data-guild-spell="${spell.id}" aria-pressed="${spell.id === selected.id}">
                  <img src="${spellIconURL(spell.id)}" alt=""><span>${escapeText(spell.name)}</span></button>`
function detailMarkup({ canResearch }, selected, text) {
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
export function guildShelf(guild, level, selectedId, text) {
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
