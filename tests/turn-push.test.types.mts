export interface TurnOptions extends Partial<
  Record<'data', { match: string }>
> {
  body: string
  icon: string
  tag: string
}

export interface TurnNotification extends TurnOptions {
  title: string
}

export type TurnEvent =
  | Record<'data', { json: () => unknown }>
  | { notification: Partial<TurnNotification> & { close: () => void } }

export type WorkerListener = (
  event: TurnEvent & { waitUntil: (task: Promise<unknown>) => void },
) => void
