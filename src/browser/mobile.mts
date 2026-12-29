import { createMobileMountCallbacks } from './mobile-mount-callbacks.mjs'
import { createMobileMountState } from './mobile-mount-state.mjs'
import { mountMobileRuntime } from './mobile-runtime.mjs'
import {
  mountMobileCore,
  mountMobileRendering,
} from './mobile-runtime-core.mjs'
import { registerMobileMount } from './mobile-shell-mount.mjs'

import type { MobileRuntime } from './mobile-runtime.types.mjs'

const MOBILE_MOUNTED = 'goonk-mobile-mounted'

function mount(): void {
  const callbacks = createMobileMountCallbacks(() => runtime)
  const model = createMobileMountState()
  const core = mountMobileCore(model, callbacks)
  const rendering = mountMobileRendering(core, callbacks)
  const runtime: MobileRuntime = mountMobileRuntime(
    core,
    rendering,
    callbacks,
    import.meta.url,
  )
  runtime.sceneMount.show()
  runtime.menus.updateControls()
  window.dispatchEvent(new Event(MOBILE_MOUNTED))
}

const spellIcon = new URL('./h3-theme/commander/magic.svg', import.meta.url)
  .href
registerMobileMount(mount, spellIcon)
