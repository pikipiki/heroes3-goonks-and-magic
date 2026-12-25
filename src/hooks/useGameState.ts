import { useSyncExternalStore } from 'react'
import { useScreenServices } from '../providers/ScreenServicesProvider/ScreenServicesProvider'
import type { CampaignCatalogueState } from '../browser/engine/campaign-schema.mjs'

export function useGameState(): CampaignCatalogueState {
  const { state } = useScreenServices()

  return useSyncExternalStore(state.subscribe, state.read)
}
