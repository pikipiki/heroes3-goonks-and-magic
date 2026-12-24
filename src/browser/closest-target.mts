export const closestTarget = <Kind extends Element>(
  event: Event,
  selector: string,
): Kind | null =>
  event.target instanceof Element ? event.target.closest<Kind>(selector) : null
