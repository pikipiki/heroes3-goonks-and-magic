import type { SendOrder } from './engine/order-codes.mjs'
import type { TroopDeploymentPayload } from './engine/troop-deployment-schema.mjs'
import type { HeroState } from './hero-sheet-data.mjs'
import type { DeploymentPage } from './troop-deployment-page.types.mjs'

export interface TroopDeployment {
  readonly show: (slot: number) => void
  readonly update: (state: HeroState) => void
  readonly paint: () => boolean
}

export interface TroopDeploymentOptions {
  readonly root: HTMLElement
  readonly command: SendOrder
}

export interface DeploymentAttempt {
  readonly revision: number
  readonly cancel: () => void
}

export interface DeploymentDraft {
  readonly heroId: number
  readonly page: DeploymentPage
  readonly opener: Element | null
  slot: number
  count: number
  direction: number | null
  message: string | undefined
  troopListKey: string | undefined
}

export type DeploymentTroop = NonNullable<
  TroopDeploymentPayload['troops']
>[number]
export type DeploymentTarget = TroopDeploymentPayload['targets'][number]

export interface DeploymentSession extends TroopDeploymentOptions {
  readonly panel: HTMLElement
  payload: TroopDeploymentPayload | null
  draft: DeploymentDraft | undefined
  pending: DeploymentAttempt | undefined
}
