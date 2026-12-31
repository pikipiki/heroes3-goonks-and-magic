import type {
  PreviewState,
  WindowState,
} from '../src/browser/hero-transition.mts'

export interface TransitionFrame extends PreviewState, WindowState {
  readonly heroId?: number
  readonly mana?: number
  readonly spellbook?: { readonly mana: number }
  readonly round?: number
  readonly townName?: string
  readonly version?: number
}
