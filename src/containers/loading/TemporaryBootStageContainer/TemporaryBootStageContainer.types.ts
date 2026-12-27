import type { TemporaryBootStageProps } from '../../../components/loading/TemporaryBootStage/TemporaryBootStage.types'

export interface TemporaryBootStageStore {
  readonly getSnapshot: () => TemporaryBootStageProps
  readonly subscribe: (notify: () => void) => () => void
}

export interface TemporaryBootStageContainerProps {
  readonly store: TemporaryBootStageStore
}
