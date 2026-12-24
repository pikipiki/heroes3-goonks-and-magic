import { freshCopy } from '../page-fixture.mjs'
import { stubGlobals } from '../virtual-clock.mjs'

const symbol = Symbol.for('heroes-goonk.locale-session')
const stored = ['fr', 'en', 'de', '', null, undefined]
const known = [
  undefined,
  null,
  { language: 'fr', initialized: true, redraw: () => 'kept' },
  { language: 'fr', initialized: false, redraw: () => 'kept' },
  { language: 'en', initialized: true, redraw: () => 1, engineLanguage: 'fr' },
]

async function start(address, session, storage) {
  const previous = globalThis[symbol]
  const restore = stubGlobals({ localStorage: storage })
  if (session === undefined) delete globalThis[symbol]
  else globalThis[symbol] = session && { ...session }
  try {
    const first = await freshCopy(address)
    const second = await freshCopy(address)
    const redrawn = first.localeSession.redraw()
    const before = { ...first.localeSession, redraw: redrawn }
    second.localeSession.language = 'fr'
    return [
      before,
      first.getLanguage(),
      first.localeSession === second.localeSession,
      globalThis[symbol] === first.localeSession,
    ]
  } finally {
    restore()
    globalThis[symbol] = previous
  }
}

export default function* localeStateCases() {
  for (const [index, session] of known.entries()) {
    for (const value of stored)
      yield [
        `session ${index} ${value}`,
        (_module, address) =>
          start(address, session, {
            getItem: (name) => (name === 'heroes-goonk.language' ? value : 'x'),
          }),
      ]
    yield [
      `session ${index} refused`,
      (_module, address) =>
        start(address, session, {
          getItem() {
            throw new Error('blocked')
          },
        }),
    ]
    yield [
      `session ${index} without storage`,
      (_module, address) => start(address, session, undefined),
    ]
  }
}
