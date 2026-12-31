export type ResourceListener = (event: Pick<Event, 'target'>) => void
export interface ResourceEvents {
  addEventListener(
    name: 'load',
    listen: ResourceListener,
    capture?: boolean,
  ): void
}
