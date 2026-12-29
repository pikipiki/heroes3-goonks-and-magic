import type { LocalSave, SaveEntry } from './recovery-saves.mjs'

export type CustomGame = readonly [
  players: number,
  humans: number,
  size: number,
  fourth: number,
  fifth: number,
]

export type RecoveryPhase =
  | 'custom-configuring'
  | 'custom-opening'
  | 'dismissed'
  | 'done'
  | 'failed'
  | 'idle'
  | 'opening'
  | 'ready'
  | 'returning'
  | 'selecting'
  | 'starting'

export interface NativeState {
  readonly mode?: string
  readonly day?: number
  readonly heroId?: number
  readonly townId?: number
  readonly lobbyReady?: boolean
  readonly customMap?: boolean
  readonly selectedIndex?: number
  readonly maps?: readonly SaveEntry[]
}

export interface RecoveryInfo {
  readonly phase: RecoveryPhase
  readonly error: string | undefined
  readonly save: string | undefined
  readonly scenario: string | undefined
  readonly busy: boolean
  readonly canDismiss: boolean
  readonly requiresReload: boolean
}

export interface RecoveryOptions {
  readonly listSaves: () => readonly Pick<LocalSave, 'name'>[]
  readonly command: (action: number, ...values: number[]) => void
  readonly onStatus?: (info: RecoveryInfo) => void
  readonly manual?: boolean
  readonly newGame?: boolean
  readonly campaign?: boolean
  readonly hosted?: boolean
  readonly custom?: CustomGame | null
  readonly skipResume?: boolean
  readonly onRestart?: () => void
  readonly onMenu?: (state: NativeState) => void
  readonly clock?: () => number
}

export type Settings = Required<RecoveryOptions>

export const resumePhases: readonly RecoveryPhase[] = [
  'opening',
  'selecting',
  'ready',
  'starting',
]
export const activePhases: readonly RecoveryPhase[] = [
  ...resumePhases,
  'custom-opening',
  'custom-configuring',
  'returning',
]

const ignore = () => undefined

export const settingsOf = (options: RecoveryOptions): Settings => ({
  onStatus: ignore,
  manual: false,
  newGame: false,
  campaign: false,
  hosted: false,
  custom: null,
  skipResume: false,
  onRestart: ignore,
  onMenu: ignore,
  clock: () => Date.now(),
  ...options,
})

export function createProgress({ onStatus, clock }: Settings) {
  let phase: RecoveryPhase = 'idle'
  let changed = clock()
  let restartNeeded = false
  let chosen: SaveEntry | undefined

  return {
    get phase() {
      return phase
    },
    get chosen() {
      return chosen
    },
    get restartNeeded() {
      return restartNeeded
    },
    elapsed: () => clock() - changed,
    wake() {
      changed = clock()
    },
    choose(entry: SaveEntry | undefined) {
      chosen = entry
    },
    requireRestart() {
      restartNeeded = true
    },
    enter(next: RecoveryPhase, error?: string) {
      phase = next
      changed = clock()
      onStatus({
        phase,
        error,
        save: chosen?.name,
        scenario: chosen?.scenario,
        busy: activePhases.includes(phase),
        canDismiss: phase !== 'starting' && phase !== 'returning',
        requiresReload: phase === 'failed' && restartNeeded,
      })
    },
  }
}

export type Progress = ReturnType<typeof createProgress>
