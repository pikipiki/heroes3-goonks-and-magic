export function createBattleAutocombat({
  command,
  onChange = () => {},
  onError = () => {},
  clock = () => Date.now(),
  retry = 500,
  timeout = 8000,
}) {
  let pending = null
  const send = (request) => {
    request.sent = clock()
    command(44, request.enabled ? 1 : 0)
  }
  const clear = () => {
    pending = null
    onChange(null)
  }
  return {
    request(state, enabled) {
      if (
        pending ||
        state.mode !== 'battle' ||
        !(
          state.canAutoCombat === true ||
          (enabled && state.canQueueAutoCombat === true)
        )
      )
        return false
      pending = {
        enabled: !!enabled,
        started: clock(),
        sent: null,
        round: state.round ?? 0,
      }
      onChange(pending.enabled)
      if (state.canAutoCombat === true) send(pending)
      return true
    },
    update(state) {
      if (!pending) return
      if (state.mode !== 'battle' || (state.round ?? 0) < pending.round) {
        clear()
        return
      }
      if (state.autoCombat === pending.enabled) {
        clear()
        return
      }
      const now = clock()
      if (now - pending.started >= timeout) {
        clear()
        onError('Autocombat did not respond. Try again.')
        return
      }
      if (
        state.canAutoCombat === true &&
        (pending.sent === null || now - pending.sent >= retry)
      )
        send(pending)
    },
    get pending() {
      return pending
    },
  }
}
