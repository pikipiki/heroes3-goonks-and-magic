export function battleActorFocus(actor, preferred) {
  if (actor === null || actor === undefined) {
    return undefined
  }
  return preferred ?? actor
}
