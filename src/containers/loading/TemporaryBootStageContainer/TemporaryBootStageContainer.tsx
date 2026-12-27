import { useSyncExternalStore } from 'react'
import { TemporaryBootStage } from '../../../components/loading/TemporaryBootStage/TemporaryBootStage'

import type { ReactNode } from 'react'
import type { TemporaryBootStageContainerProps } from './TemporaryBootStageContainer.types'

export function TemporaryBootStageContainer({
  store,
}: TemporaryBootStageContainerProps): ReactNode {
  const view = useSyncExternalStore(store.subscribe, store.getSnapshot)

  return <TemporaryBootStage {...view} />
}
