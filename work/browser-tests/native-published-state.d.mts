import type { Page } from 'playwright-core'
import type { PublishedStateObserver } from './native-published-state.types.mts'

export type {
  PublishedMap,
  WornArtifact,
  PublishedFrame,
  PublishedState,
  PublishedStateObserver,
} from './native-published-state.types.mts'

export function followPublishedState(
  page: Page,
): Promise<PublishedStateObserver>
