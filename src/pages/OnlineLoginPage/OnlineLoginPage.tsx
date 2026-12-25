import { OnlineLoginContainer } from '../../containers/online/OnlineLoginContainer/OnlineLoginContainer'
import type { ReactNode } from 'react'
import type { OnlineLoginPageProps } from './OnlineLoginPage.types'

export function OnlineLoginPage({
  services: { state, rename, connect, leave },
}: OnlineLoginPageProps): ReactNode {
  return (
    <OnlineLoginContainer
      state={state}
      rename={rename}
      connect={connect}
      leave={leave}
    />
  )
}
