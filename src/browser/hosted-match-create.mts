import { mountHostedCastles } from './hosted-castles.mjs'
import { createHostedCodeCopy } from './hosted-code-copy.mjs'
import { copyInvitation, createCodeRow } from './hosted-invitation-codes.mjs'
import { createMapPicker } from './hosted-map-picker.mjs'
import {
  creationFailure,
  readInvitations,
  readMatchAnswer,
  readyMessage,
  refusalMessage,
  type HostTranslate,
  type MatchAnswer,
} from './hosted-match-answer.mjs'
import {
  createCatalogues,
  type HostedCatalogue,
  type HostedScenario,
} from './hosted-match-catalogue.mjs'
import {
  createLaunchButton,
  createLoader,
  elementIn,
  fillTimer,
  labelForm,
  mountForm,
} from './hosted-match-form.mjs'
import { requestHostedMatch } from './hosted-match-request.mjs'
import { createMatchSettings } from './hosted-match-settings.mjs'
import {
  render,
  showCastles,
  showStage,
  type CreationContext,
  type CreationSession,
  type MatchCreated,
  type MatchRequest,
} from './hosted-match-view.mjs'
import { required } from './required-value.mjs'
import { scenarioTitle } from './scenario-title.mjs'
import { startWait } from './timed-wait.mjs'
import {
  createUIElement,
  detachUIPanel,
  useScreenComponents,
} from './ui/material-components.mjs'

type Launch = () => Promise<unknown>

const patience = 5000

function createRequest(endpoint: string, showServerWait: () => void) {
  const request: MatchRequest = (path, options, onWait = showServerWait) =>
    requestHostedMatch(
      new URL(`/hosted/matches${path}`, endpoint),
      { credentials: 'omit', redirect: 'error', ...options },
      onWait,
    )

  return request
}

function showRetry({ session, form, translate }: CreationContext) {
  const retry = createUIElement('button')
  session.retry = retry
  retry.type = 'button'
  retry.dataset.createMatch = 'retry'
  retry.textContent = translate(
    'Retry loading scenarios',
    'Réessayer de charger les scénarios',
  )
  form.status.after(retry)
}

const isPreferred = ({ width, castles }: HostedScenario) =>
  width === 36 && castles?.every((choices) => Number(choices?.length) > 1)

function offerMaps(
  { session, form, translate }: CreationContext,
  { scenarios, turnMinutes }: HostedCatalogue,
) {
  const { timerField, timer, map, status } = form
  session.scenarios = scenarios
  const durations = Array.isArray(turnMinutes) ? turnMinutes : undefined
  if (durations) map.after(timerField)
  else detachUIPanel(timerField, form.form)

  fillTimer(timer, durations ?? [], translate)
  session.selected = scenarios.find(isPreferred) ?? scenarios[0]
  status.textContent = scenarios.length
    ? ''
    : translate(
        'No compatible scenario for this player count.',
        'Aucune carte compatible avec ce nombre de joueurs.',
      )
}

async function listMaps(context: CreationContext) {
  const { session, form, picker, loader, translate } = context
  if (session.pending) return

  session.pending = true
  showStage(context, form.form)
  session.retry?.remove()
  session.retry = undefined
  form.status.textContent = ''
  loader.show(translate('Loading scenarios…', 'Chargement des scénarios…'))
  const waiting = startWait(patience)
  void waiting.finished.then(context.showServerWait)
  render(context)
  picker.filters.clear()
  try {
    const total = Number(form.players.value)
    offerMaps(context, await context.catalogues.load(total))
  } catch {
    session.scenarios = []
    session.selected = undefined
    form.status.textContent = translate(
      'Could not load the scenario list.',
      'Impossible de charger la liste des scénarios.',
    )
    if (form.section.isConnected) showRetry(context)
  } finally {
    waiting.cancel()
    loader.hide()
    session.pending = false
    showCastles(context)
  }
}

function showCodes(
  context: CreationContext,
  answer: MatchAnswer,
  humans: number,
) {
  const { form, session, launch, personalCode, translate } = context
  const { token, invited } = readInvitations(answer)
  personalCode.setCode(token)
  form.codes.replaceChildren(
    ...invited.map((invitation) => createCodeRow(invitation, translate)),
    launch,
    personalCode.element,
  )
  showStage(context, form.codes)
  form.status.textContent = readyMessage(answer, humans, translate)
  const { name } = required(session.selected, 'selected scenario')
  context.onCreated(answer.matchId, token, scenarioTitle(name), humans)
}

async function createMatch(context: CreationContext) {
  const { session, form, castles, loader, settings, translate } = context
  const { selected } = session
  if (session.pending || !selected) return

  const { body, humans } = settings.prepare(form, castles, selected)
  session.pending = true
  form.status.textContent = ''
  loader.show(translate('Creating the match…', 'Création de la partie…'))
  render(context)
  try {
    const response = await context.request('', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    })
    const answer = await readMatchAnswer(response)
    if (!response.ok) {
      form.status.textContent = refusalMessage(answer, translate)

      return
    }

    showCodes(context, answer, humans)
    settings.forget()
  } catch {
    form.status.textContent = creationFailure(translate)
  } finally {
    loader.hide()
    session.pending = false
    render(context)
  }
}

function chooseMap(context: CreationContext, button: HTMLElement) {
  const { session, form, castles, catalogues, picker } = context
  const chosen = picker.choose(button)
  if (!chosen) return

  const { choice, humans } = chosen
  if (choice !== session.selected) {
    session.selected = choice
    form.players.value = String(choice.players)
    session.scenarios = required(
      catalogues.get(choice.players),
      'hosted catalogue',
    ).scenarios
    showCastles(context)
  }

  if (humans !== undefined) castles.setHumanCount(humans)

  form.status.textContent = ''
  render(context)
}

function startLaunch(launch: HTMLButtonElement, onLaunch: Launch) {
  launch.disabled = true
  void onLaunch().finally(() => {
    launch.disabled = false
  })
}

function activate(
  context: CreationContext,
  button: HTMLButtonElement,
  onLaunch: Launch,
) {
  const { session, form, castles, picker, personalCode, launch } = context
  if (!form.section.contains(button)) return false

  if (castles.activate(button)) return true

  if (button === form.map && !form.map.disabled) void picker.show()

  if (button.hasAttribute('data-picker-close')) form.picker.close()

  if (button.hasAttribute('data-filter-reset')) picker.filters.reset()

  if (button.hasAttribute('data-choice-value') && form.picker.open)
    chooseMap(context, button)

  if (button === form.submit) void createMatch(context)

  if (button === session.retry) void listMaps(context)

  if (button === launch) startLaunch(launch, onLaunch)

  if (button === personalCode.button) void personalCode.copy()

  if (button.dataset.createMatch === 'copy')
    copyInvitation(button, context.translate)

  return true
}

function createContext(
  endpoint: string,
  french: boolean,
  onCreated: MatchCreated,
): CreationContext {
  const translate: HostTranslate = (english, frenchText) =>
    french ? frenchText : english

  const form = mountForm()
  const session: CreationSession = {
    scenarios: [],
    selected: undefined,
    pending: false,
  }
  const loader = createLoader(form.section)

  const showServerWait = () =>
    loader.show(
      translate(
        'Waiting for the dedicated server…',
        'En attente du serveur dédié…',
      ),
    )

  const request = createRequest(endpoint, showServerWait)
  const catalogues = createCatalogues(request)
  const picker = createMapPicker({
    form,
    catalogues,
    french,
    translate,
    getSelected: () => session.selected,
    getCastles: () => context.castles,
  })
  const castles = mountHostedCastles(
    elementIn(form.roster, '[data-create-castles]'),
    french,
    () => render(context),
  )
  const context: CreationContext = {
    session,
    form,
    castles,
    catalogues,
    picker,
    loader,
    personalCode: createHostedCodeCopy(french),
    launch: createLaunchButton(translate),
    french,
    translate,
    showServerWait,
    request,
    settings: createMatchSettings(),
    onCreated,
  }

  return context
}

export function mountHostedMatchCreation(
  root: Element,
  open: Element,
  endpoint: string | null | undefined,
  french: boolean,
  onCreated: MatchCreated,
  onLaunch: Launch,
) {
  if (!endpoint) return undefined

  const context = createContext(endpoint, french, onCreated)
  const { session, form, translate } = context
  labelForm(form, translate)
  root.prepend(form.section)
  useScreenComponents(form.picker)
  for (const inactive of [form.timerField, form.roster])
    detachUIPanel(inactive, form.form)

  for (const inactive of [form.form, form.codes])
    detachUIPanel(inactive, form.section)

  form.players.addEventListener('change', () => void listMaps(context))

  return (button: HTMLButtonElement) => {
    if (button !== open) return activate(context, button, onLaunch)

    if (session.stage !== form.codes && !session.scenarios.length)
      void listMaps(context)

    return true
  }
}
