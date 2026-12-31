import { runInNewContext } from 'node:vm'
import { setFlagsFromString } from 'node:v8'

setFlagsFromString('--expose-gc')
const collectGarbage: typeof globalThis.gc = runInNewContext('gc')

export const nextTurn: () => Promise<void> = () =>
  new Promise<void>((resolve) => setImmediate(resolve))

export async function freeMemory(): Promise<void> {
  await nextTurn()
  if (typeof collectGarbage !== 'function') {
    throw new Error('The VM does not expose garbage collection')
  }

  collectGarbage()
  await nextTurn()
}
