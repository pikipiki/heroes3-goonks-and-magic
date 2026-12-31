export interface CloneableEvent extends Event {
  readonly constructor: new (type: string) => Event
}

export interface CloneEventWindow {
  addEventListener(
    name: string,
    listener: (event: CloneableEvent) => void,
    capture: boolean,
  ): void
}
