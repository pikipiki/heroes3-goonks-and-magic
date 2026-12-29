import type { Language } from './locale-state.mjs'

export interface MobileBattleViewOptions {
  readonly portrait: boolean
  readonly vertical: boolean
  readonly view: string
  readonly width: number
  readonly height: number
  readonly language: Language
}

export interface MobileBattleViewControl {
  sync(options?: MobileBattleViewOptions): void
}
