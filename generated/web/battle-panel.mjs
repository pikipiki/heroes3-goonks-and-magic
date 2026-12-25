import { battleGuidance } from './battle-guidance.mjs'
import { canInspectBattle } from './battle-inspection.mjs'
import {
  battleInstruction,
  battleSceneText,
  battleTitle,
} from './battle-instruction.mjs'
import { battleCapabilities, battleTeamCapabilities } from './battle-phase.mjs'
import {
  shownUnits,
  unitDisplayName,
  unitEffects,
  unitStats,
  unitSubtitle,
} from './battle-shown-unit.mjs'
import { orderCodes } from './engine/order-codes.mjs'
import { required } from './required-value.mjs'
import { enemyLossDescription } from './ui/battle-losses.mjs'
const unknownStack = -1
function labelScene(scene, label) {
  if (scene.getAttribute('aria-label') !== label)
    scene.setAttribute('aria-label', label)
}
function autoLabel(automatic, french) {
  if (automatic) return french ? 'Arrêter l’autocombat' : 'Stop auto combat'
  return french ? 'Activer l’autocombat' : 'Start auto combat'
}
function renderTeamActions(team, { state, french, pendingAuto, pendingSpell }) {
  const capabilities = battleTeamCapabilities(state)
  const waiting = pendingAuto !== null || !!pendingSpell
  const busy =
    pendingAuto !== null || pendingSpell?.action === orderCodes.setAutoCombat
  const automatic = !!state.autoCombat
  const retreat = required(
    team.querySelector('[data-ui=battle-retreat]'),
    '[data-ui=battle-retreat]',
  )
  const auto = required(
    team.querySelector('[data-ui=battle-auto]'),
    '[data-ui=battle-auto]',
  )
  retreat.disabled = !capabilities.retreat || waiting
  auto.disabled = !capabilities.auto || waiting
  auto.setAttribute('aria-pressed', String(automatic))
  auto.setAttribute('aria-busy', String(busy))
  auto.setAttribute('aria-label', autoLabel(automatic, french))
  const symbol = automatic ? '■' : '▶'
  auto.textContent = busy ? '…' : symbol
}
function inspectLabel(unit, french) {
  if (!unit?.name) return french ? 'Voir la fiche' : 'View details'
  return `${french ? 'Voir la fiche de ' : 'View details: '}${unit.name}`
}
function statPill({ title, text }) {
  const pill = document.createElement('span')
  pill.className = 'battle-stat-pill'
  pill.title = title
  pill.textContent = text
  return pill
}
function renderEffects(panel, text) {
  const line = panel.querySelector('.battle-spell-effects')
  if (!text) {
    line?.remove()
    return
  }
  if (line) {
    if (line.textContent !== text) line.textContent = text
    return
  }
  const added = document.createElement('p')
  added.className = 'battle-spell-effects'
  added.textContent = text
  required(panel.querySelector('.battle-panel-card'), 'battle card').append(
    added,
  )
}
function describeSituation(view, { target }) {
  const { state, effective, french, oneClick } = view
  return {
    state,
    french,
    oneClick,
    target,
    capabilities: battleCapabilities(effective),
    guidance: battleGuidance(effective),
    pathShown: !!view.selected && view.moving,
    awaitingAuto: view.pendingAuto === true,
    cancellingSpell: !!view.pendingSpell,
  }
}
export function createBattlePanel(parts) {
  const { panel, scene, stats } = parts
  let card = ''
  let shownStats = ''
  function followUnit(unit, situation) {
    const next = [
      unit?.stackId,
      unit?.id,
      unit?.name,
      situation.state.autoCombat,
      situation.capabilities.tactics,
    ].join(':')
    if (card === next) return
    card = next
    panel.scrollTop = 0
    panel.scrollLeft = 0
  }
  function renderInspection(unit, { state, french }) {
    const inspect = required(
      panel.querySelector('[data-ui=battle-inspect-current]'),
      '[data-ui=battle-inspect-current]',
    )
    const stack = unit?.stackId
    inspect.disabled = !canInspectBattle(state) || !Number.isInteger(stack)
    inspect.dataset.inspectStack = String(stack ?? unknownStack)
    inspect.setAttribute('aria-label', inspectLabel(unit, french))
  }
  function renderStats(values) {
    parts.statsMount.toggle(values.length > 0)
    const next = JSON.stringify(values)
    if (!values.length || shownStats === next) return
    shownStats = next
    stats.replaceChildren(...values.map(statPill))
  }
  return {
    render(view) {
      const { state, french } = view
      const units = shownUnits(state, view.selected)
      const { shown, details } = units
      const situation = describeSituation(view, units)
      renderTeamActions(parts.team, view)
      followUnit(shown, situation)
      renderInspection(details, view)
      const { tactics } = situation.capabilities
      const subtitle = unitSubtitle(units, tactics, french)
      parts.subtitle.textContent = subtitle
      parts.subtitleMount.toggle(!!subtitle)
      const name = shown ? unitDisplayName(shown, french) : null
      required(
        panel.querySelector('.battle-turn'),
        '.battle-turn',
      ).textContent = battleTitle(situation, name)
      renderStats(unitStats(units, french))
      renderEffects(panel, state.autoCombat ? '' : unitEffects(details, french))
      parts.selection.textContent = battleInstruction(situation)
      const losses = enemyLossDescription(view.effective)
      labelScene(
        scene,
        [battleSceneText(situation), losses].filter(Boolean).join('. '),
      )
    },
    leave(french) {
      labelScene(scene, french ? 'Scène de jeu tactile' : 'Touch game scene')
    },
  }
}
