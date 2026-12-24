import { siegeTargets } from './battle-siege.mjs'
const catapult = 'core:catapult'
function reachableText({ ready, cells }) {
  if (!ready) return ''
  const plural = cells.length === 1 ? '' : 's'
  return `${cells.length} case${plural} accessible${plural}. `
}
const targetHints = ({ shotTargets, meleeTargets, beneficialTargets }) =>
  [
    shotTargets.length && 'Viseur bleu : touche l’ennemi pour tirer. ',
    meleeTargets.length && 'Épées dorées : ennemis à portée de frappe. ',
    beneficialTargets.length &&
      'Croix verte : alliés pouvant recevoir un soin ou sort bénéfique. ',
  ]
    .filter(Boolean)
    .join('')
function spellSides({ spellTargets, beneficialTargets }) {
  const allies =
    beneficialTargets.length || spellTargets.some((unit) => !unit.enemy)
  const enemies = spellTargets.some((unit) => unit.enemy)
  return [allies && '+ Alliés', enemies && '◇ Ennemis'].filter(Boolean)
}
function spellHint({ state, guidance }) {
  const spell = state.selectedSpell || 'Spell'
  const sides = spellSides(guidance)
  if (sides.length) return `${spell} · ${sides.join(' · ')}`
  return (state.battleCells ?? []).every((cell) => cell.spellTarget === false)
    ? `${spell} · No valid target.`
    : `${spell} · Choose a valid target, then confirm.`
}
const spellLegend = (french) =>
  french
    ? ' · Touche une cible valide pour lancer · + Allié · ◇ Ennemi · ⊘ Impossible'
    : ' · Tap a valid target to cast · + Ally · ◇ Enemy · ⊘ Invalid'
function siegeText({ state, french }) {
  if (state.activeUnit?.key === catapult)
    return french
      ? 'Choisis une section de rempart marquée en rouge, puis confirme le tir.'
      : 'Choose a red wall target, then confirm the shot.'
  return french
    ? 'Choisis un ennemi ou un rempart marqué en rouge, puis confirme.'
    : 'Choose an enemy or a red wall target, then confirm.'
}
const tacticsText = ({ capabilities, guidance }) =>
  capabilities.endTactics
    ? `${reachableText(guidance)}Touche une case dorée, puis « Placer ». La troupe reste sélectionnée.`
    : 'Placement en cours de validation ou de préparation…'
function attackText({ state, guidance }, target) {
  if (guidance.shotTargets.includes(target))
    return 'Double touche l’ennemi pour tirer.'
  return state.activeUnit?.shooter
    ? 'Melee attack · Target cannot be shot from here.'
    : 'Melee attack · Confirm to strike.'
}
function moveText({ state, guidance, oneClick }) {
  const press = oneClick
    ? 'Touche une case accessible pour y déplacer la troupe.'
    : 'Touche une case dorée pour voir le trajet, puis retouche-la pour marcher.'
  const magic = state.heroSpellCastLimitReached
    ? ' Hero magic returns next round.'
    : ''
  return `${targetHints(guidance)}Tour ${state.round} · ${reachableText(guidance)}${press}${magic}`
}
function automaticText(situation) {
  const { state, french, awaitingAuto, cancellingSpell } = situation
  if (awaitingAuto && !state.autoCombat)
    return 'Autocombat dès que ta troupe peut jouer.'
  if (cancellingSpell) return 'Cancelling spell…'
  if (state.spellTargeting) return spellHint(situation) + spellLegend(french)
  if (state.autoCombat)
    return 'L’ordinateur joue pour ton équipe. Arrête l’auto en haut pour reprendre la main.'
  if (state.manualControl !== false) return null
  return french
    ? 'Autocombat arrêté · Attente de ton prochain tour…'
    : 'Autocombat stopped · Waiting for your next turn…'
}
export function battleInstruction(situation) {
  const { state, capabilities, target } = situation
  if (siegeTargets(state).length) return siegeText(situation)
  const automatic = automaticText(situation)
  if (automatic) return automatic
  if (capabilities.tactics) return tacticsText(situation)
  if (!capabilities.combatReady)
    return `Tour ${state.round ?? 1} · Animation ou tour adverse…`
  if (target?.enemy) return attackText(situation, target)
  if (situation.pathShown)
    return 'Trajet affiché · Touche à nouveau la même case pour marcher.'
  return moveText(situation)
}
export function battleSceneText(situation) {
  const { state, guidance } = situation
  const { actor, ready, cells } = guidance
  if (ready && actor)
    return `Créature active : ${actor.name} × ${actor.count}. ${cells.length} cases accessibles. ${targetHints(guidance)}`.trim()
  return state.spellTargeting ? spellHint(situation) : 'Champ de bataille'
}
export function battleTitle({ state, capabilities, french }, name) {
  if (state.autoCombat) return french ? 'Autocombat' : 'Auto combat'
  if (capabilities.tactics && name !== null)
    return `${french ? 'À placer · ' : 'To place · '}${name}`
  if (capabilities.tactics)
    return french ? 'Placement des troupes' : 'Placing army'
  if (name) return name
  if ((state.round ?? 0) > 0)
    return french ? 'Combat en cours' : 'Battle in progress'
  return french ? 'Préparation du combat' : 'Combat preparation'
}
