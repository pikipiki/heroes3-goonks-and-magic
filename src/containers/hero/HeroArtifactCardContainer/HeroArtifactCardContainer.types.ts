import type { StateSource } from '../../../browser/engine/state-store.types.mjs'
import type {
  HeroArtifactCardActions,
  HeroArtifactCardState,
} from '../../../components/hero/HeroArtifactCard/HeroArtifactCard.types'

export interface HeroArtifactCardContainerProps {
  readonly state: StateSource<HeroArtifactCardState>
  readonly actions: HeroArtifactCardActions
  readonly dock: HTMLElement
}
