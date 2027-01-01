import type { Mock } from 'vitest'

import type {
  RecoveryInfo,
  RecoveryOptions,
} from '../../src/browser/recovery-progress.mts'
import type {
  SaveDirectory,
  SaveMetadata,
} from '../../src/browser/recovery-saves.types.mts'
import type { createSessionRecovery } from '../../src/browser/recovery-session.mts'

export interface RecoveryFileFixture {
  readonly readdir: SaveDirectory['readdir']
  readonly stat: (filepath: string) => SaveMetadata | undefined
}

export interface SessionRecoveryFixture {
  readonly recovery: ReturnType<typeof createSessionRecovery>
  readonly command: Mock<RecoveryOptions['command']>
  readonly onStatus: Mock<(recovery: RecoveryInfo) => void>
  readonly advance: (elapsed: number) => void
  readonly last: () => RecoveryInfo | undefined
}

export interface RecoveryWindowFixture extends Pick<
  EventTarget,
  'addEventListener' | 'dispatchEvent'
> {
  readonly location: { href: string; replace: Mock<(next: string) => void> }
  readonly history: {
    replaceState: Mock<(state: unknown, title: string, next: string) => string>
  }
  readonly setInterval: Mock<() => number>
  readonly clearInterval: Mock<(timer: number) => void>
}
