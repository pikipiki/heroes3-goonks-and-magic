import { paintCreaturePortraits } from './creature-portraits.mjs'
import { createDialogOpener } from './dialog-opener.mjs'
import { getLanguage } from './locale-state.mjs'
import {
  escapeUI,
  renderMarkup,
  resourceCostMarkup,
  screenHeaderMarkup,
  uiText,
} from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'

interface UpgradeUnit {
  readonly id?: number
  readonly key?: string
  readonly name?: string
  readonly fromName?: string
  readonly count: number
}

export interface UpgradeQuote {
  readonly armyId?: number
  readonly hash: number
  readonly status?: string
  readonly error?: unknown
  readonly unavailableReason?: string
  readonly units?: readonly UpgradeUnit[]
  readonly cost?: readonly number[]
}

export interface UpgradeOperation {
  readonly armyId: number
  readonly hash: number
  readonly status: string
}

export interface UpgradeState {
  readonly turn?: boolean
  readonly heroWindow?: { readonly owned?: boolean } | null
  readonly resources?: readonly number[]
  readonly resourceTypes?: readonly unknown[]
  readonly armyUpgradeOperation?: UpgradeOperation | null
  readonly armyUpgradeQuote?: UpgradeQuote | null
}

export type Portrait = (unit: UpgradeUnit) => string

interface UpgradeView {
  readonly quote: UpgradeQuote | null
  readonly affordable: boolean
  readonly allowed: boolean
  readonly pending: boolean
  readonly status: string
  readonly prices: string
}

export interface UpgradeRequest {
  quote: UpgradeQuote | null
  message: string
  pending: boolean
  running: boolean
  failed: boolean
}

type LocalizedText = readonly [english: string, french: string]

const nothingAvailable: LocalizedText = [
  'No upgrades are available here.',
  'Aucune amélioration disponible ici.',
]
const unavailableMessages: Readonly<Record<string, LocalizedText>> = {
  noTown: [
    'This hero is not in a town. Enter a town that can upgrade these creatures.',
    'Ce héros ne se trouve dans aucun château. Entre dans un château permettant d’améliorer ces créatures.',
  ],
  wrongTown: [
    'This town cannot upgrade these creatures. Visit a town of their faction with the required upgraded dwellings.',
    'Ce château ne peut pas améliorer ces créatures. Rejoins un château de leur faction disposant des bâtiments d’amélioration nécessaires.',
  ],
  requiredBuilding: [
    'The required upgraded dwellings are not built in this town.',
    'Les bâtiments nécessaires à l’amélioration de ces créatures ne sont pas construits dans ce château.',
  ],
  noEvolution: [
    'These creatures have no further available evolution.',
    'Ces créatures n’ont plus d’évolution disponible.',
  ],
}

export function armyUpgradeAffordable(
  quote: Pick<UpgradeQuote, 'units' | 'cost'> | null | undefined,
  resources: readonly number[] = [],
): boolean {
  return (
    Boolean(quote?.units?.length) &&
    (quote?.cost || []).every(
      (cost, index) => cost >= 0 && cost <= (resources[index] || 0),
    )
  )
}

export function armyUpgradeUnavailableMessage(
  quote: Pick<UpgradeQuote, 'unavailableReason'> | null | undefined,
  language: string = getLanguage(),
): string {
  const [english, french] =
    unavailableMessages[String(quote?.unavailableReason)] || nothingAvailable

  return language === 'fr' ? french : english
}

function quoteStatus(quote: UpgradeQuote | null, affordable: boolean) {
  if (!quote)
    return uiText(
      'Calculating the maximum available evolutions…',
      'Calcul des évolutions maximales disponibles…',
    )

  if (quote.error)
    return uiText(
      'The total cost exceeds the game limit.',
      'Le coût total dépasse la limite du jeu.',
    )

  if (!quote.units?.length) return armyUpgradeUnavailableMessage(quote)

  return affordable
    ? uiText(
        'Confirm the total cost for all intermediate evolutions.',
        'Confirme le coût total de toutes les évolutions intermédiaires.',
      )
    : uiText(
        'Not enough resources for all evolutions.',
        'Ressources insuffisantes pour toutes les évolutions.',
      )
}

function upgradesMarkup({ quote, prices }: UpgradeView, portrait: Portrait) {
  const units = (quote?.units || []).map(
    (unit) =>
      `<article class="army-upgrade-unit">${portrait(unit)}<div><span>${escapeUI(unit.fromName)} × ${unit.count}</span><strong>→ ${escapeUI(unit.name)} × ${unit.count}</strong></div></article>`,
  )

  return `<p>${uiText('Maximum evolution available here, for each stack.', 'Évolution maximale disponible ici, pour chaque troupe.')}</p>${units.join('')}<div class="army-upgrade-cost"><strong>${uiText('Total cost', 'Coût total')}</strong>${prices || '—'}</div>`
}

function panelMarkup(view: UpgradeView, portrait: Portrait) {
  const { quote, affordable, allowed, pending } = view
  const unavailable = quote && !quote.error && !quote.units?.length
  const status = `<p role="status">${escapeUI(view.status)}</p>`
  const header = screenHeaderMarkup({
    title: uiText('Upgrade all', 'Tout améliorer'),
    titleId: 'army-upgrades-title',
  })
  const confirmation = unavailable
    ? ''
    : `${status}<button class="primary" data-army-upgrade-confirm ${!quote || !affordable || !allowed || pending ? 'disabled' : ''}>${uiText('Confirm upgrades', 'Confirmer les améliorations')}</button>`
  const cancel = unavailable
    ? uiText('Back', 'Retour')
    : uiText('Cancel', 'Annuler')

  return `${header}<div class="progression-scroll">${unavailable ? status : upgradesMarkup(view, portrait)}</div><footer>${confirmation}<button data-army-upgrade-cancel ${pending ? 'disabled' : ''}>${cancel}</button></footer>`
}

function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'progression-page army-upgrades-page'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', 'army-upgrades-title')

  return panel
}

export function createUpgradePage(root: HTMLElement, portrait: Portrait) {
  const panel = createPanel()
  const opener = createDialogOpener()
  let signature = ''

  return {
    panel,
    mount() {
      opener.remember()
      root.append(panel)
    },
    unmount() {
      signature = ''
      panel.remove()
      useModalBoundary(panel)
      opener.restore()
    },
    paint(state: UpgradeState, { quote, pending, message }: UpgradeRequest) {
      const { resources, resourceTypes, turn, heroWindow } = state
      const allowed = Boolean(turn) && heroWindow?.owned !== false
      const key = JSON.stringify([
        quote,
        pending ? null : resources,
        resourceTypes,
        allowed,
        pending,
        message,
        getLanguage(),
      ])
      if (key === signature) return

      signature = key
      const affordable = armyUpgradeAffordable(quote, resources)
      const status = pending
        ? uiText('Upgrading…', 'Amélioration en cours…')
        : message || quoteStatus(quote, affordable)
      const prices = resourceCostMarkup({
        values: quote?.cost || [],
        resourceTypes,
      })
      const view = { quote, affordable, allowed, pending, status, prices }
      renderMarkup(panel, panelMarkup(view, portrait))
      paintCreaturePortraits(panel)
    },
  }
}
