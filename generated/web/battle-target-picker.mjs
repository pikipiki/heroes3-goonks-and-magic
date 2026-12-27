import { damageText, isSelectedUnit } from './battle-shown-unit.mjs'
import { siegePickerTargets } from './battle-siege.mjs'
import { sceneActionNode } from './scene-action.mjs'
import { splitButtonNode } from './ui/split-button.mjs'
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
const TARGET_PORTRAIT_EDGE = 90
function statsNode(target) {
  if (isWall(target) || target.attack === undefined) {
    return null
  }
  const damage = damageText(target, '–')
  const stats = document.createElement('small')
  stats.className = 'target-split-stats'
  stats.textContent = `⚔️ ${target.attack} 🛡️ ${target.defense} 💥 ${damage} 💨 ${target.speed}`
  return stats
}
function targetPicture(target) {
  if (isWall(target)) {
    const icon = document.createElement('span')
    icon.className = 'siege-target-icon'
    icon.setAttribute('aria-hidden', 'true')
    icon.textContent = '◎'
    return icon
  }
  const picture = document.createElement('canvas')
  picture.className = 'target-split-art'
  picture.width = TARGET_PORTRAIT_EDGE
  picture.height = TARGET_PORTRAIT_EDGE
  picture.dataset['unitPreview'] = `${target.x},${target.y}`
  picture.setAttribute('aria-hidden', 'true')
  return picture
}
function confirmNodes({ targets, picked, guidance, casting, french }) {
  const label = document.createElement('span')
  if (!picked) {
    label.textContent = french ? 'Aucune cible' : 'No target'
    return [label]
  }
  const picture = targetPicture(picked)
  label.className = 'target-split-copy'
  const title = document.createElement('strong')
  const amount = isWall(picked) ? '' : `× ${picked.count}`
  const name = `${targets.indexOf(picked) + 1}. ${picked.name ?? ''} ${amount}`
  title.textContent = `${actionLabel(picked, casting, french)} · ${name}`
  label.append(title)
  const stats = statsNode(picked)
  if (stats) {
    label.append(stats)
  }
  const badge = targetBadge(picked, guidance, french)
  if (badge) {
    const indicator = document.createElement('small')
    if (badge.tone) {
      indicator.className = badge.tone
    }
    indicator.textContent = badge.text
    label.append(indicator)
  }
  return [picture, label]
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
export function targetPickerNodes(options) {
  const { picked, guidance, french } = options
  const header = document.createElement('div')
  header.className = 'target-picker-head'
  header.append(
    sceneActionNode({ label: 'Enemies', action: 'battle-enemies' }),
    sceneActionNode({ label: 'Allies', action: 'battle-allies' }),
    sceneActionNode({ label: 'Back', action: 'target-picker-back' }),
  )
  const choice = splitButtonNode({
    className: 'target-picker-split',
    confirmChildren: confirmNodes(options),
    confirmAttributes: { 'data-ui': 'target-picker-confirm' },
    selectMarker: 'data-target-select',
    menuLabel: french ? 'Choisir la cible' : 'Choose target',
    options: targetOptions(options),
    disabled: !picked || holds(guidance.invalidSpellTargets, picked),
  })
  return [header, choice]
}
