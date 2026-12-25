export const resumePhases = ['opening', 'selecting', 'ready', 'starting']
export const activePhases = [
  ...resumePhases,
  'custom-opening',
  'custom-configuring',
  'returning',
]
const ignore = () => undefined
export const settingsOf = (options) => ({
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
export function createProgress({ onStatus, clock }) {
  let phase = 'idle'
  let changed = clock()
  let restartNeeded = false
  let chosen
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
    choose(entry) {
      chosen = entry
    },
    requireRestart() {
      restartNeeded = true
    },
    enter(next, error) {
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
