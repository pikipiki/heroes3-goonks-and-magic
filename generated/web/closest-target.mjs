export const closestTarget = (event, selector) =>
  event.target instanceof Element ? event.target.closest(selector) : null
