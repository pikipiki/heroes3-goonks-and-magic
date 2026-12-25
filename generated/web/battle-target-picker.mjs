import { damageText, isSelectedUnit } from './battle-shown-unit.mjs'
import { siegePickerTargets } from './battle-siege.mjs'
import { escapeUI } from './ui/primitives.mjs'
import { splitButtonMarkup } from './ui/split-button.mjs'
const isWall = (target) => 'siege' in target
const holds = (units, target) => units.some((unit) => unit === target)
function targetBadge(target, guidance, french) {
  const badge = (frenchText, englishText, tone) => ({
    text: french ? frenchText : englishText,
    ...(tone ? { tone } : {}),
  })
  if (holds(guidance.invalidSpellTargets, target))
    return badge('⊘ Sort impossible', '⊘ Cannot target')
  if (holds(guidance.spellTargets, target))
    return target.enemy
      ? badge('◇ Sort · Ennemi', '◇ Spell · Enemy', 'spell-enemy-indicator')
      : badge('+ Sort · Allié', '+ Spell · Ally', 'spell-ally-indicator')
  if (holds(guidance.beneficialTargets, target))
    return badge('+ Soin / Bénéfique', '+ Heal / Buff', 'spell-ally-indicator')
  if (holds(guidance.shotTargets, target))
    return badge(
      '◎ Tir sans déplacement',
      '◎ Shoot without moving',
      'ranged-indicator',
    )
  if (holds(guidance.meleeTargets, target))
    return badge('⚔ À portée d’épée', '⚔ Within sword range', 'melee-indicator')
  return null
}
export function chooseTarget(state, guidance, tab, selected) {
  const allies = tab === 'allies'
  const units = (state.battleUnits ?? []).filter(
    (unit) => state.spellTargeting || !!unit.enemy !== allies,
  )
  const targets = siegePickerTargets(state, units, { allies })
  const picked =
    targets.find((target) => isSelectedUnit(target, selected)) ??
    targets.find((target) => !holds(guidance.invalidSpellTargets, target)) ??
    targets[0] ??
    null
  return { targets, picked }
}
function actionLabel(target, casting, french) {
  if (casting) return french ? 'Lancer' : 'Cast'
  if (target.enemy) return french ? 'Attaquer' : 'Attack'
  return french ? 'Cibler' : 'Target'
}
function statsMarkup(target) {
  if (isWall(target) || target.attack === undefined) return ''
  const damage = damageText(target, '–')
  return `<small class="target-split-stats">⚔️ ${target.attack} 🛡️ ${target.defense} 💥 ${damage} 💨 ${target.speed}</small>`
}
function badgeMarkup(badge) {
  if (!badge) return ''
  const tone = badge.tone ? ` class="${badge.tone}"` : ''
  return `<small${tone}>${badge.text}</small>`
}
function confirmMarkup({ targets, picked, guidance, casting, french }) {
  if (!picked) return `<span>${french ? 'Aucune cible' : 'No target'}</span>`
  const wall = isWall(picked)
  const picture = wall
    ? '<span class="siege-target-icon" aria-hidden="true">◎</span>'
    : `<canvas class="target-split-art" width="90" height="90" data-unit-preview="${picked.x},${picked.y}" aria-hidden="true"></canvas>`
  const name = `${targets.indexOf(picked) + 1}. ${escapeUI(picked.name)} ${wall ? '' : `× ${picked.count}`}`
  const badge = badgeMarkup(targetBadge(picked, guidance, french))
  return `${picture}<span class="target-split-copy"><strong>${actionLabel(picked, casting, french)} · ${name}</strong>${statsMarkup(picked)}${badge}</span>`
}
function targetOptions({ targets, picked, guidance, french }) {
  const wall = french ? 'Rempart' : 'Wall'
  return targets.map((target, index) => {
    const amount = isWall(target) ? wall : `× ${target.count}`
    const badge = targetBadge(target, guidance, french)
    return {
      value: `${target.x},${target.y}`,
      label: `${index + 1}. ${target.name} ${amount}${badge ? ` · ${badge.text}` : ''}`,
      selected: picked === target,
      disabled: holds(guidance.invalidSpellTargets, target),
    }
  })
}
export function targetPickerMarkup(options) {
  const { picked, guidance, french, button } = options
  const tabs = [
    button('Enemies', 'battle-enemies'),
    button('Allies', 'battle-allies'),
    button('Back', 'target-picker-back'),
  ].join('')
  const choice = splitButtonMarkup({
    className: 'target-picker-split',
    confirmHtml: confirmMarkup(options),
    confirmAttributes: 'data-ui="target-picker-confirm"',
    selectAttributes: 'data-target-select',
    menuLabel: french ? 'Choisir la cible' : 'Choose target',
    options: targetOptions(options),
    disabled: !picked || holds(guidance.invalidSpellTargets, picked),
  })
  return `<div class="target-picker-head">${tabs}</div>${choice}`
}
