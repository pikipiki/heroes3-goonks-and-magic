import { createStateStore } from './engine/state-store.mjs'
async function decodePicture(path) {
  const picture = new Image()
  picture.src = path
  try {
    await picture.decode()
    return true
  } catch {
    return false
  }
}
export function createPictureLibrary(decode = decodePicture) {
  const pictures = createStateStore(new Map())
  const requests = new Map()
  async function decodeAndPublish(path) {
    const isReady = await decode(path)
    pictures.publish(new Map(pictures.read()).set(path, isReady))
  }
  function request(path) {
    const started = requests.get(path)
    const isMissing = pictures.read().get(path) === false
    if (started && !isMissing) {
      return started
    }
    const next = decodeAndPublish(path)
    requests.set(path, next)
    return next
  }
  async function load(paths) {
    await Promise.all(paths.map(request))
  }
  function warm(paths) {
    void load(paths.filter((path) => !requests.has(path)))
  }
  return { pictures, load, warm }
}
