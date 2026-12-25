import type { HostedCastles } from './hosted-castles.mjs'
import type { createHostedCodeCopy } from './hosted-code-copy.mjs'
import type { createMapPicker } from './hosted-map-picker.mjs'
import type { HostTranslate } from './hosted-match-answer.mjs'
import {
  scenarioMetadata,
  type Catalogues,
  type HostedScenario,
} from './hosted-match-catalogue.mjs'
import type { createLoader, HostedForm } from './hosted-match-form.mjs'
import type { createMatchSettings } from './hosted-match-settings.mjs'
import { playerBreakdown, scenarioDetails } from './scenario-details.mjs'
import { showScenarioPreview } from './scenario-preview.mjs'
import { scenarioTitle } from './scenario-title.mjs'
import { detachUIPanel } from './ui/material-components.mjs'

export type MatchCreated = (
  matchId: string | undefined,
  hostToken: string,
  name: string,
  humans: number,
) => void

export type MatchRequest = (
  path: string,
  options?: RequestInit,
  onWait?: () => void,
) => Promise<Response>

export interface CreationSession {
  scenarios: readonly HostedScenario[]
  selected: HostedScenario | undefined
  pending: boolean
  stage?: HTMLElement
  retry?: HTMLButtonElement | undefined
}

export interface CreationContext {
  readonly session: CreationSession
  readonly form: HostedForm
  readonly castles: HostedCastles
  readonly catalogues: Catalogues
  readonly picker: ReturnType<typeof createMapPicker>
  readonly loader: ReturnType<typeof createLoader>
  readonly personalCode: ReturnType<typeof createHostedCodeCopy>
  readonly launch: HTMLButtonElement
  readonly french: boolean
  readonly translate: HostTranslate
  readonly showServerWait: () => void
  readonly request: MatchRequest
  readonly settings: ReturnType<typeof createMatchSettings>
  readonly onCreated: MatchCreated
}

export function showStage(
  { session, form }: CreationContext,
  next: HTMLElement,
) {
  const { stage } = session
  if (stage === next) return

  if (stage) detachUIPanel(stage, form.section)

  session.stage = next
  form.status.before(next)
}

function renderRoster({ session, form, castles, french }: CreationContext) {
  const { roster, submit, players, rosterCount, mapDetails } = form
  const { selected } = session
  if (!selected) {
    detachUIPanel(roster, form.form)

    return
  }

  if (!roster.parentNode) submit.before(roster)

  const humans = castles.humanSeats.length
  const computers = Number(players.value) - humans
  rosterCount.textContent = playerBreakdown(humans, computers, french)
  mapDetails.textContent = scenarioDetails(
    scenarioMetadata(selected, humans),
    french,
  )
}

export function render(context: CreationContext) {
  const { session, form, castles } = context
  const { players, cheats, timer, map, submit } = form
  const { pending, selected } = session
  for (const control of [players, cheats, timer, map])
    control.disabled = pending

  submit.disabled = pending || !selected
  castles.setPending(pending)
  renderRoster(context)
}

export function showCastles(context: CreationContext) {
  const { session, form, castles, translate } = context
  const { selected } = session
  showScenarioPreview(form.map.querySelector('img'), selected?.id)
  form.mapName.textContent = selected
    ? scenarioTitle(selected.name)
    : translate('Choose a map', 'Choisir une carte')
  if (!selected) form.mapDetails.textContent = ''

  castles.update(selected)
  render(context)
}
