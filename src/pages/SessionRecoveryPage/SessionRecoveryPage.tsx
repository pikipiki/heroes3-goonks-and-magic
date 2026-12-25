import { SessionRecoveryContainer } from '../../containers/recovery/SessionRecoveryContainer/SessionRecoveryContainer'
import { useTranslation } from '../../hooks/useTranslation'
import { Toolbar, Typography } from '../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { SessionRecoveryPageProps } from './SessionRecoveryPage.types'

export function SessionRecoveryPage({
  services: { state, titleId, dismiss },
}: SessionRecoveryPageProps): ReactNode {
  const translate = useTranslation()

  return (
    <>
      <Toolbar
        component="header"
        variant="dense"
        disableGutters
        className="ui-screen-header"
      >
        <Typography component="h2" variant="h2" id={titleId}>
          {translate('recovery.title')}
        </Typography>
      </Toolbar>
      <SessionRecoveryContainer state={state} dismiss={dismiss} />
    </>
  )
}
