import type { BattleActorPoint } from './battle-actor-focus.types.mjs'

export function battleActorFocus<
  ActorPoint extends BattleActorPoint,
  PreferredPoint extends BattleActorPoint,
>(
  actor: ActorPoint | null | undefined,
  preferred: PreferredPoint | null | undefined,
): ActorPoint | PreferredPoint | undefined {
  if (actor === null || actor === undefined) {
    return undefined
  }

  return preferred ?? actor
}
