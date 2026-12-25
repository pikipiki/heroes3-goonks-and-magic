export type AttachNative = (host: Element) => () => void

const ORIGIN_NAME = 'native-viewport-origin'

function moveInto(host: Element, native: Element): () => void {
  const origin = document.createComment(ORIGIN_NAME)

  function restore(): void {
    origin.replaceWith(native)
  }

  native.before(origin)
  host.append(native)

  return restore
}

export function createNativeViewport(native: Element): AttachNative {
  function attach(host: Element): () => void {
    return moveInto(host, native)
  }

  return attach
}
