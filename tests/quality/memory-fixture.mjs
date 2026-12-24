import { runInNewContext } from 'node:vm'
import { setFlagsFromString } from 'node:v8'

setFlagsFromString('--expose-gc')
const collectGarbage = runInNewContext('gc')

export const nextTurn = () => new Promise((resolve) => setImmediate(resolve))

export async function freeMemory() {
  await nextTurn()
  collectGarbage()
  await nextTurn()
}
