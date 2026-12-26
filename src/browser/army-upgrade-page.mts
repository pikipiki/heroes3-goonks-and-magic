import {
  describeCreaturePortrait,
  paintCreaturePortrait,
} from './creature-portraits.mjs'
import { createDialogOpener } from './dialog-opener.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { resourcePrices } from './resource-prices.mjs'
import {
  disposeMaterialRoot,
  readMessage,
  showArmyUpgradePage,
  updateScreen,
} from './ui/mui-runtime.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
import type {
  ArmyUpgradePagePort,
  UpgradePortraitSource,
  UpgradeQuote,
  UpgradeRequest,
  UpgradeState,
  UpgradeUnit,
} from './army-upgrade-page.types.mjs'
import type { StateStore } from './engine/state-store.types.mjs'
import type { ModalContract } from './ui/contracts.mjs'
import type { MessageKey } from '../i18n/messages'
import type {
  ArmyUpgradeActions,
  ArmyUpgradeRow,
  ArmyUpgradeViewState,
} from '../pages/ArmyUpgradePage/ArmyUpgradePage.types'

const MODAL: ModalContract = {
  name: 'progression',
  modal: true,
  close: '[data-army-upgrade-close]',
}
const TITLE_ID = 'army-upgrades-title'
const UNAVAILABLE_MESSAGE_KEYS: ReadonlyMap<string, MessageKey> = new Map([
  ['noTown', 'armyUpgrade.noTown'],
  ['wrongTown', 'armyUpgrade.wrongTown'],
  ['requiredBuilding', 'armyUpgrade.requiredBuilding'],
  ['noEvolution', 'armyUpgrade.noEvolution'],
])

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
  const reason = quote?.unavailableReason ?? ''
  const messageKey =
    UNAVAILABLE_MESSAGE_KEYS.get(reason) ?? 'armyUpgrade.unavailable'

  return readMessage(messageKey, language === 'fr' ? 'fr' : 'en')
}

function quoteStatus(quote: UpgradeQuote | null, affordable: boolean): string {
  const language = getLanguage()
  if (!quote) {
    return readMessage('armyUpgrade.calculating', language)
  }

  if (quote.error) {
    return readMessage('armyUpgrade.costLimit', language)
  }

  if (!quote.units?.length) {
    return armyUpgradeUnavailableMessage(quote, language)
  }

  const messageKey = affordable
    ? 'armyUpgrade.reviewCost'
    : 'armyUpgrade.insufficient'

  return readMessage(messageKey, language)
}

function upgradeRow(
  unit: UpgradeUnit,
  position: number,
  portraitSource: UpgradePortraitSource | undefined,
): ArmyUpgradeRow {
  const { count } = unit
  const rowKey = `${position}`
  const fromName = unit.fromName ?? ''
  const name = unit.name ?? ''
  const portrait = portraitSource
    ? describeCreaturePortrait(unit, portraitSource(unit))
    : undefined

  return { key: rowKey, fromName, name, count, portrait }
}

function describeUpgrade(
  state: UpgradeState,
  { quote, pending, message }: UpgradeRequest,
  portraitSource: UpgradePortraitSource | undefined,
): ArmyUpgradeViewState {
  const { resources, resourceTypes, turn, heroWindow } = state
  const affordable = armyUpgradeAffordable(quote, resources)
  const allowed = Boolean(turn) && heroWindow?.owned !== false
  const hasQuote = quote !== null && !quote.error
  const unavailable = hasQuote && !quote.units?.length
  const canConfirm = allowed && affordable && !pending
  const language = getLanguage()
  const status = pending
    ? readMessage('armyUpgrade.upgrading', language)
    : message || quoteStatus(quote, affordable)
  const values = quote?.cost ?? []
  const prices = resourcePrices({ values, resourceTypes })
  const units = quote?.units ?? []
  const rows = units.map((unit, position) =>
    upgradeRow(unit, position, portraitSource),
  )

  return { rows, prices, status, unavailable, pending, canConfirm }
}

function createPanel(): HTMLElement {
  const panel = document.createElement('section')
  panel.className = 'progression-page army-upgrades-page'
  panel.dataset['uiScreen'] = 'progression'
  panel.dataset['uiApp'] = 'heroes'
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-labelledby', TITLE_ID)

  return panel
}

export function createUpgradePage(
  root: HTMLElement,
  actions: ArmyUpgradeActions,
  portraitSource: UpgradePortraitSource | undefined,
): ArmyUpgradePagePort {
  const panel = createPanel()
  const opener = createDialogOpener()
  let source: StateStore<ArmyUpgradeViewState> | null = null
  let signature = ''

  function mount(): void {
    opener.remember()
    root.append(panel)
  }

  function unmount(): void {
    signature = ''
    source = null
    required(useModalBoundary(panel, MODAL), 'army upgrade boundary').setOpen(
      false,
    )
    disposeMaterialRoot(panel, false)
    panel.remove()
    opener.restore()
  }

  function paint(state: UpgradeState, request: UpgradeRequest): void {
    const { resources, resourceTypes, turn, heroWindow } = state
    const { quote, pending, message } = request
    const allowed = Boolean(turn) && heroWindow?.owned !== false
    const signatureKey = JSON.stringify([
      quote,
      pending ? null : resources,
      resourceTypes,
      allowed,
      pending,
      message,
      getLanguage(),
    ])
    if (signatureKey === signature) {
      return
    }

    signature = signatureKey
    const view = describeUpgrade(state, request, portraitSource)
    const mounted = source
    if (mounted) {
      updateScreen(() => mounted.publish(view))

      return
    }

    source = createStateStore(view)
    showArmyUpgradePage(panel, {
      state: source,
      actions,
      paintCanvas: paintCreaturePortrait,
    })
    useModalBoundary(panel, MODAL)
  }

  return { panel, mount, unmount, paint }
}
