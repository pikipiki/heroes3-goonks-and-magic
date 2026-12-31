export function createReliefPresence({ show, hide }) {
  let ready
  let isAwake = false
  function appear() {
    if (ready && isAwake) {
      show(ready)
    }
  }
  function accept(painter) {
    ready = painter
    appear()
  }
  function forget() {
    ready = undefined
  }
  function isReady() {
    return ready !== undefined
  }
  function wake() {
    if (!isAwake) {
      isAwake = true
      appear()
    }
  }
  function rest() {
    isAwake = false
    hide()
  }
  return { accept, forget, isReady, wake, rest }
}
