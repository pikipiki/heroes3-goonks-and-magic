import { createStateStore } from './engine/state-store.mjs'
import { getLanguage } from './i18n.mjs'
import type { CampaignCatalogueState } from './engine/campaign-schema.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { StateSource, StateStore } from './engine/state-store.mjs'
import type { Language } from './locale-state.mjs'

export interface ScreenServices {
  readonly state: StateSource<CampaignCatalogueState>
  readonly language: StateSource<Language>
  readonly send: SendOrder
}

export interface PublishedScreenServices {
  readonly services: ScreenServices
  readonly publish: StateStore<CampaignCatalogueState>['publish']
}

const LANGUAGE_EVENT = 'goonk-language'

const languageSource: StateSource<Language> = {
  read: getLanguage,
  subscribe(listener) {
    window.addEventListener(LANGUAGE_EVENT, listener)
    return () => window.removeEventListener(LANGUAGE_EVENT, listener)
  },
}

export function createScreenServices(send: SendOrder): PublishedScreenServices {
  const state = createStateStore<CampaignCatalogueState>({})
  return {
    services: { state, language: languageSource, send },
    publish: state.publish,
  }
}
