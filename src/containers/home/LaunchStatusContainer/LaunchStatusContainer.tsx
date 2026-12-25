import { useState } from 'react'
import { LaunchFailure } from '../../../components/home/LaunchFailure/LaunchFailure'
import { LaunchProgress } from '../../../components/home/LaunchProgress/LaunchProgress'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import type { ReactNode } from 'react'
import type { LaunchAction } from '../../../browser/menu-launch.mjs'
import type { LaunchStatusContainerProps } from './LaunchStatusContainer.types'

export function LaunchStatusContainer({
  state,
  actions,
}: LaunchStatusContainerProps): ReactNode {
  const { launch } = useSource(state)
  const [restarting, setRestarting] = useState(false)
  const translate = useTranslation()

  function restart(action: LaunchAction): void {
    setRestarting(true)
    actions.restart(action)
  }

  return launch?.failed ? (
    <LaunchFailure
      title={translate('launch.failed')}
      message={translate('launch.failedHelp')}
      restartLabel={translate('launch.restart')}
      restarting={restarting}
      onRestart={() => restart(launch.action)}
    />
  ) : (
    <LaunchProgress
      message={translate('launch.openingProgress')}
      progressLabel={translate('launch.opening')}
    />
  )
}
