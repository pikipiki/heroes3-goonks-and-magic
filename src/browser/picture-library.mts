import { createStateStore } from './engine/state-store.mjs'
import type {
  LoadedPictures,
  PictureLibrary,
} from './picture-library.types.mjs'

async function decodePicture(path: string): Promise<boolean> {
  const picture = new Image()
  picture.src = path

  try {
    await picture.decode()

    return true
  } catch {
    return false
  }
}

export function createPictureLibrary(
  decode: (path: string) => Promise<boolean> = decodePicture,
): PictureLibrary {
  const pictures = createStateStore<LoadedPictures>(new Map())
  const requests = new Map<string, Promise<void>>()

  async function decodeAndPublish(path: string): Promise<void> {
    const isReady = await decode(path)
    pictures.publish(new Map(pictures.read()).set(path, isReady))
  }

  function request(path: string): Promise<void> {
    const started = requests.get(path)
    const isMissing = pictures.read().get(path) === false

    if (started && !isMissing) {
      return started
    }

    const next = decodeAndPublish(path)
    requests.set(path, next)

    return next
  }

  async function load(paths: readonly string[]): Promise<void> {
    await Promise.all(paths.map(request))
  }

  function warm(paths: readonly string[]): void {
    void load(paths.filter((path) => !requests.has(path)))
  }

  return { pictures, load, warm }
}
