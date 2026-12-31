import type { Page } from 'playwright-core'
import type { EngineState } from '../../src/browser/engine/engine-state.mts'
import type { MapRequestState } from '../../src/browser/lobby-map-request.mts'
import type { OnlineLobbyState } from '../../src/browser/online-lobby-state.mts'

import type { MapOverview, MapRegion } from '../../src/browser/map-overview.mts'

export interface PublishedMap {
  readonly mapOverview: MapOverview & { readonly viewport: MapRegion }
}

interface WornArtifact {
  readonly slot: number
  readonly name: string
  readonly description: string
  readonly icon: number
}

type PublishedFrame = Omit<NonNullable<EngineState>, 'mapOverview'> &
  Pick<MapRequestState, 'wogOptions'> &
  Pick<OnlineLobbyState, 'mapsLoading' | 'selectedMap'> & {
    readonly equipment?: readonly WornArtifact[]
  }

export type PublishedState = PublishedFrame | (PublishedFrame & PublishedMap)

export interface PublishedStateObserver {
  current(): PublishedState | null
  lastActions(): unknown[]
  until<Match extends PublishedState>(
    accept: (state: PublishedState) => state is Match,
    message: string,
    limit?: number,
  ): Promise<Match>
  until(
    accept: (state: PublishedState) => unknown,
    message: string,
    limit?: number,
  ): Promise<PublishedState>
  untilMode<Mode extends string>(
    mode: Mode,
  ): Promise<PublishedState & { readonly mode: Mode }>
  onState(listener: (state: PublishedState | null) => void): () => void
}

export function followPublishedState(
  page: Page,
): Promise<PublishedStateObserver>
