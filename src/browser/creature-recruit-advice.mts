import { openCreatureAdviceDialog } from './creature-advice-dialog.mjs'
import { adviseCreatureExchange } from './creature-exchange-advisor.mjs'
import { renderOnce } from './creature-view-markup.mjs'
import { getLanguage } from './locale-state.mjs'
import { bindPress } from './mobile-press.mjs'
import { required } from './required-value.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { showRecruitAdviceTrigger } from './ui/mui-runtime.mjs'

import type {
  ExchangeAdvice,
  ExchangeUnit,
} from './creature-exchange-advisor.mjs'
import type {
  AdviceState,
  CreatureViewState,
  ShownUnit,
  ViewUnit,
} from './creature-view-state.mjs'

export interface RecruitAdvice {
  readonly candidate: ViewUnit
  readonly advice: ExchangeAdvice<ExchangeUnit>
}

const isPositive = (amount: number | undefined) =>
  amount !== undefined && amount > 0

function candidateCount(state: AdviceState, unit: ViewUnit) {
  const { recruitAmount, recruitMaximum, advisorCandidateCount } = state
  if (state.mode === 'recruit') {
    if (isPositive(recruitAmount)) return recruitAmount

    return isPositive(recruitMaximum) ? recruitMaximum : unit.count
  }

  if (isPositive(advisorCandidateCount)) return advisorCandidateCount

  return isPositive(unit.count) ? unit.count : unit.growth
}

export function creatureRecruitAdvice(
  state: AdviceState | null | undefined,
  unit: ShownUnit,
  language: string,
): RecruitAdvice | null {
  const army = state?.advisorArmy
  if (!army || !unit?.name || state.mode === 'fort') return null

  const roster = (army.slots || []).map((entry, slot) => ({ ...entry, slot }))
  if (roster.some((entry) => entry.name && entry.id === unit.id)) return null

  const count = candidateCount(state, unit)
  if (count === undefined || !(count > 0)) return null

  const candidate = { ...unit, count }
  const advice = adviseCreatureExchange<ExchangeUnit>(
    candidate,
    roster,
    language,
  )

  return advice && advice.action !== 'merge' ? { candidate, advice } : null
}

export function createAdviceAnchor(panel: Element, container: Element) {
  let shown: RecruitAdvice | null = null

  function openDialog() {
    const { candidate, advice } = required(shown, 'creature advice')
    openCreatureAdviceDialog({
      container,
      unit: candidate,
      advice,
      fr: getLanguage() === 'fr',
      belowTop: true,
    })
  }

  function anchorIn(stage: Element, present: Element | null) {
    if (present) return present

    const anchor = createUIElement('div')
    anchor.classList.add('creature-advice-anchor')
    stage.classList.add('creature-stage--advice')
    stage.append(anchor)

    return anchor
  }

  function presentAnchor(stage: Element) {
    const anchor = panel.querySelector('.creature-advice-anchor')
    if (!anchor || (shown && anchor.parentElement === stage)) return anchor

    anchor.parentElement?.classList.remove('creature-stage--advice')
    anchor.remove()

    return null
  }

  return (state: CreatureViewState, unit: ShownUnit) => {
    const stage = required(
      panel.querySelector('.creature-stage'),
      'creature stage',
    )

    shown = creatureRecruitAdvice(state, unit, getLanguage())
    const present = presentAnchor(stage)
    if (!shown) return

    const anchor = anchorIn(stage, present)
    const { candidate, advice } = shown
    const title = advice.headline
    const label = `${candidate.name} : ${title}`
    const { verdict } = advice
    renderOnce(anchor, { label, title, verdict }, showRecruitAdviceTrigger)
    const trigger = anchor.querySelector<HTMLButtonElement>(
      '[data-creature-advice]',
    )
    if (trigger && trigger.dataset['directPress'] !== 'true')
      bindPress(trigger, openDialog)
  }
}
