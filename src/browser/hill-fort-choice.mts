import type {
  FortOperation,
  FortQuote,
  FortTroop,
  HillFortState,
} from './engine/hill-fort-schema.mjs'

export interface FortChoice {
  readonly selected: readonly number[]
  readonly confirming: boolean
  readonly pending: number | null
  readonly outcome: FortOperation | null
}

export interface FortSession extends FortChoice {
  readonly fort: HillFortState
}

const RUNNING = 'running'

export const EMPTY_CHOICE: FortChoice = {
  selected: [],
  confirming: false,
  pending: null,
  outcome: null,
}

export function upgradableTroops({ units }: FortQuote): readonly FortTroop[] {
  return units.filter(({ available }) => available)
}

export function toggleTroop(
  { selected }: FortChoice,
  slot: number,
): readonly number[] {
  return selected.includes(slot)
    ? selected.filter((chosen) => chosen !== slot)
    : [...selected, slot]
}

export function toggleAllTroops({
  fort,
  selected,
}: FortSession): readonly number[] {
  const slots = upgradableTroops(fort.hillFort).map(({ slot }) => slot)

  return selected.length === slots.length ? [] : slots
}

export function selectionMask(selected: readonly number[]): number {
  return selected.reduce((mask, slot) => mask | (1 << slot), 0)
}

function answerTo(
  { hillFort, hillFortOperation }: HillFortState,
  pending: number,
): FortOperation | null {
  if (
    hillFortOperation?.hash === pending &&
    hillFortOperation.armyId === hillFort.armyId &&
    hillFortOperation.status !== RUNNING
  ) {
    return hillFortOperation
  }

  return null
}

export function choiceAfter(
  session: FortSession,
  next: HillFortState,
): FortChoice {
  const { fort, pending, outcome } = session

  if (pending === null) {
    return fort.hillFort.hash === next.hillFort.hash
      ? session
      : { ...EMPTY_CHOICE, outcome }
  }

  const answer = answerTo(next, pending)

  return answer ? { ...EMPTY_CHOICE, outcome: answer } : session
}
