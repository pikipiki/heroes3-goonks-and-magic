import {
  createArmyDock,
  type ArmyDock,
  type ArmySelection,
  type TroopAction,
} from './army-panel-dock.mjs'
import { armyTexts, type ArmyTexts } from './army-panel-texts.mjs'
import {
  appendArmyRoster,
  appendMissingVisitor,
  refreshRosterActions,
} from './army-roster.mjs'
import {
  refreshArmySlot,
  unitKeyOf,
  type Army,
  type ArmySlot,
  type TroopPortrait,
} from './army-slot.mjs'
import { required } from './required-value.mjs'

export interface ArmyMove {
  readonly fromArmy: number
  readonly fromSlot: number
  readonly toArmy: number
  readonly toSlot: number
  readonly amount: number
}

export interface ArmyPanelOptions {
  readonly body: Element
  readonly armies?: readonly Army[]
  readonly portrait?: TroopPortrait
  readonly onMove: (move: ArmyMove) => void
  readonly onTransferAll?:
    ((source: number, destination: number) => void) | undefined
  readonly onInfo?: TroopAction | undefined
  readonly onManage?: TroopAction | undefined
  readonly onUpgradeAll?: ((army: number) => void) | undefined
  readonly showVisitorPlaceholder?: boolean
  readonly readOnly?: boolean
  readonly onMessage?: (message: string) => void
}

export type ArmyPanel = HTMLDivElement & {
  refreshArmies: (nextArmies?: readonly Army[]) => boolean
}

interface PanelSession {
  readonly texts: ArmyTexts
  readonly panel: HTMLDivElement
  readonly rosters: HTMLElement
  readonly dock: ArmyDock
  readonly entries: ArmySlot[]
  readonly sections: Map<number, HTMLElement>
  armies: readonly Army[]
  selection: ArmySelection | null
  pending: boolean
}

type PanelHandlers = Pick<
  ArmyPanelOptions,
  'onMove' | 'onInfo' | 'onTransferAll' | 'onUpgradeAll'
> &
  Required<Pick<ArmyPanelOptions, 'onMessage' | 'readOnly' | 'portrait'>>

function select(session: PanelSession, selection: ArmySelection | null): void {
  session.selection = selection
  session.dock.follow(selection)
  for (const { button, army, slot } of session.entries) {
    const active =
      !!selection && army === selection.army && slot === selection.slot
    button.classList.toggle('selected', active)
    button.setAttribute('aria-pressed', String(active))
  }
}

function refusedSplit(
  { texts, dock }: PanelSession,
  occupied: boolean,
  separated: number,
  count: number,
): string | null {
  if (!dock.split.checked) return null

  if (occupied) return texts.chooseEmpty

  return !Number.isInteger(separated) || separated < 1 || separated >= count
    ? texts.chooseAmount(count - 1)
    : null
}

function pressSlot(
  session: PanelSession,
  handlers: PanelHandlers,
  army: number,
  slot: number,
): void {
  if (session.pending) return

  const { selection, dock } = session
  const unit =
    session.armies.find((candidate) => candidate.id === army)?.slots?.[slot] ||
    null
  if (!selection || handlers.readOnly) {
    if (unit) select(session, { army, slot, unit })

    return
  }

  if (selection.army === army && selection.slot === slot) {
    if (handlers.onInfo) handlers.onInfo(army, slot)
    else select(session, null)

    return
  }

  const amount = dock.split.checked ? Number(dock.amount.value) : 0
  const refusal = refusedSplit(session, !!unit, amount, selection.unit.count)
  if (refusal !== null) {
    handlers.onMessage(refusal)

    return
  }

  session.pending = true
  dock.startMove()
  handlers.onMove({
    fromArmy: selection.army,
    fromSlot: selection.slot,
    toArmy: army,
    toSlot: slot,
    amount,
  })
}

function startTransfer(session: PanelSession, button: HTMLButtonElement): void {
  const { panel, dock, texts } = session
  session.pending = true
  button.setAttribute('aria-busy', 'true')
  for (const control of panel.querySelectorAll<
    HTMLButtonElement | HTMLInputElement
  >('button,input'))
    control.disabled = true

  dock.status.textContent = texts.transferring
}

function unlockControls(session: PanelSession): void {
  session.pending = false
  for (const { button } of session.entries) button.disabled = false

  for (const transfer of session.rosters.querySelectorAll('.army-transfer-all'))
    transfer.removeAttribute('aria-busy')
}

const sameArmies = (next: readonly Army[], current: readonly Army[]) =>
  next.length === current.length &&
  next.every((army, index) => army.id === current[index]?.id)

function refresh(
  session: PanelSession,
  { readOnly, portrait }: PanelHandlers,
  armies: readonly Army[],
): void {
  const { entries, texts } = session
  const chosen = session.pending || readOnly ? null : session.selection
  session.armies = armies
  unlockControls(session)
  for (const army of armies) {
    const section = required(session.sections.get(army.id), 'army roster')
    refreshRosterActions(section, army, armies)
    for (const entry of entries)
      if (entry.army === army.id) refreshArmySlot(entry, army, texts, portrait)
  }

  const unchanged =
    chosen &&
    entries.some(
      ({ army, slot, unitKey }) =>
        army === chosen.army &&
        slot === chosen.slot &&
        unitKey === unitKeyOf(chosen.unit),
    )
  if (!unchanged) select(session, null)
}

function openSession(
  { onManage, onInfo }: ArmyPanelOptions,
  armies: readonly Army[],
  readOnly: boolean,
): PanelSession {
  const texts = armyTexts()
  const panel = document.createElement('div')
  panel.className = 'army-panel'
  const rosters = document.createElement('div')
  rosters.className = 'army-rosters'
  const dock = createArmyDock({
    texts,
    readOnly,
    onManage,
    onInfo,
    selected: () => session.selection,
    isPending: () => session.pending,
  })
  const session: PanelSession = {
    texts,
    panel,
    rosters,
    dock,
    entries: [],
    sections: new Map(),
    armies,
    selection: null,
    pending: false,
  }

  return session
}

function appendRosters(
  session: PanelSession,
  handlers: PanelHandlers,
  withVisitor: boolean,
): void {
  const { armies, texts, rosters, entries, sections } = session
  const { readOnly, portrait, onTransferAll, onUpgradeAll } = handlers
  const options = {
    armies,
    texts,
    portrait,
    withVisitor,
    transfer:
      readOnly || !onTransferAll
        ? undefined
        : (button: HTMLButtonElement, source: Army, destination: Army) => {
            if (session.pending) return

            startTransfer(session, button)
            onTransferAll(source.id, destination.id)
          },
    upgrade:
      readOnly || !onUpgradeAll
        ? undefined
        : (army: number) => {
            if (!session.pending) onUpgradeAll(army)
          },
    press: (army: number, slot: number) =>
      pressSlot(session, handlers, army, slot),
  }
  for (const army of armies)
    sections.set(army.id, appendArmyRoster(rosters, army, entries, options))

  if (withVisitor && armies.length < 2) appendMissingVisitor(rosters, texts)
}

export function renderArmyPanel(options: ArmyPanelOptions): ArmyPanel {
  const {
    body,
    armies = [],
    portrait = () => null,
    showVisitorPlaceholder = false,
    readOnly = false,
    onMessage = () => {},
  } = options
  const handlers = { ...options, portrait, readOnly, onMessage }
  const session = openSession(options, armies, readOnly)
  const { panel, rosters, dock } = session
  panel.dataset['armyCount'] = String(
    showVisitorPlaceholder ? Math.max(2, armies.length) : armies.length,
  )
  panel.append(rosters, dock.element)
  body.replaceChildren(panel)
  appendRosters(session, handlers, showVisitorPlaceholder)

  return Object.assign(panel, {
    refreshArmies(nextArmies: readonly Army[] = []) {
      if (!sameArmies(nextArmies, session.armies)) return false

      refresh(session, handlers, nextArmies)

      return true
    },
  })
}
