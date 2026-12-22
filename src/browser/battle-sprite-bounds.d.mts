export interface SpriteBounds {
  readonly stackId?: number
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly renderX?: number
  readonly renderY?: number
}

declare global {
  var goonkBattleSpriteBounds: readonly SpriteBounds[] | undefined
  var goonkBattleSpriteBoundsComplete: boolean | undefined
}
