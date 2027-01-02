import { writeFileSync } from 'node:fs'

const COMPLETED: string[] = []
const DESTINATION = process.env['GOONK_MOBILE_TRACE']
const TRACE = Symbol.for('goonk.mobile.completed')

function recordCompleted(status: number): void {
  if (status !== 0 || !DESTINATION) {
    return
  }

  if (!COMPLETED.length) {
    throw new Error('Empty assertion trace')
  }

  writeFileSync(DESTINATION, JSON.stringify(COMPLETED), { flag: 'wx' })
}

if (DESTINATION) {
  Reflect.defineProperty(globalThis, TRACE, { value: COMPLETED })
  process.once('exit', recordCompleted)
}
