const ORIGIN_NAME = 'native-viewport-origin'
function moveInto(host, native) {
  const origin = document.createComment(ORIGIN_NAME)
  function restore() {
    origin.replaceWith(native)
  }
  native.before(origin)
  host.append(native)
  return restore
}
export function createNativeViewport(native) {
  function attach(host) {
    return moveInto(host, native)
  }
  return attach
}
