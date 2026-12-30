import type { Mock } from 'vitest'

import type { FullscreenListeners } from '../../src/browser/mobile-viewport.types.mts'

export interface FullscreenFixture {
  readonly handlers: Partial<FullscreenListeners>
  readonly requestFullscreen: Mock<() => Promise<void>>
  press(target: object | null): void
  click(target: object | null): void
}
