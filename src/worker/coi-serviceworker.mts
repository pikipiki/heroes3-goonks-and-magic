import { registerReleaseCache } from './cache.mts'
import { registerNotifications } from './notifications.mts'

import type { OfflineRelease } from './site.types.mts'

declare const self: ServiceWorkerGlobalScope

declare const GOONK_OFFLINE_RELEASE_METADATA: OfflineRelease | null
const scope = new URL(self.registration.scope)

function fileUrl(file: string): URL {
  return new URL(file, scope)
}

registerReleaseCache(self, scope, GOONK_OFFLINE_RELEASE_METADATA)
registerNotifications(self, fileUrl)
