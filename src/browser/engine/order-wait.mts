export type OrderOutcome = 'abandoned' | 'expired' | 'observed'

export type SentOrder<Details> = Details & { readonly started: number }

export interface OrderWaitOptions<Details, State> {
  readonly isObserved: (state: State, order: SentOrder<Details>) => boolean
  readonly isAbandoned?: (state: State, order: SentOrder<Details>) => boolean
  readonly lifetime?: number
  readonly clock?: () => number
}

export interface OrderWait<Details, State> {
  readonly pending: SentOrder<Details> | null
  begin(details: Details): void
  forget(): void
  settle(
    state: State,
  ): { outcome: OrderOutcome; order: SentOrder<Details> } | null
}

export function createOrderWait<Details extends object, State>({
  isObserved,
  isAbandoned = () => false,
  lifetime = Infinity,
  clock = () => Date.now(),
}: OrderWaitOptions<Details, State>): OrderWait<Details, State> {
  let pending: SentOrder<Details> | null = null

  function outcomeOf(
    state: State,
    order: SentOrder<Details>,
  ): OrderOutcome | null {
    if (isAbandoned(state, order)) return 'abandoned'

    if (clock() - order.started > lifetime) return 'expired'

    return isObserved(state, order) ? 'observed' : null
  }

  return {
    get pending() {
      return pending
    },
    begin(details) {
      pending = { ...details, started: clock() }
    },
    forget() {
      pending = null
    },
    settle(state) {
      if (!pending) return null

      const order = pending
      const outcome = outcomeOf(state, order)
      if (!outcome) return null

      pending = null

      return { outcome, order }
    },
  }
}
