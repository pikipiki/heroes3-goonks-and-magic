import { TitleHeader } from '../../components/layout/TitleHeader/TitleHeader'
import { SessionRecoveryContainer } from '../../containers/recovery/SessionRecoveryContainer/SessionRecoveryContainer'
import { useTranslation } from '../../hooks/useTranslation'
import type { ReactNode } from 'react'
import type { SessionRecoveryPageProps } from './SessionRecoveryPage.types'

export function SessionRecoveryPage({
  services: { state, titleId, dismiss },
}: SessionRecoveryPageProps): ReactNode {
  const translate = useTranslation()

  return (
    <>
      <TitleHeader title={translate('recovery.title')} titleId={titleId} />
      <SessionRecoveryContainer state={state} dismiss={dismiss} />
    </>
  )
}
