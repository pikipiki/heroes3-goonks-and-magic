import { settleScreen } from './screen-play.mjs'

const menuSession = Symbol.for('heroes-goonk.ui-menu')

function hideFocusRing() {
  const { prototype } = Element
  const native = prototype.matches
  prototype.matches = function matches(selector) {
    return selector !== ':focus-visible' && native.call(this, selector)
  }
  return () => {
    prototype.matches = native
  }
}

export async function withoutFocusRing(action) {
  const restore = hideFocusRing()
  const session = globalThis[menuSession]
  if (session) Object.assign(session, { active: null, shieldUntil: 0 })
  try {
    return await action()
  } finally {
    restore()
  }
}

export function createFrames() {
  let waiting = new Map()
  let last = 0
  const plan = (action) => {
    waiting.set(++last, action)
    return last
  }
  const cancel = (order) => waiting.delete(order)
  return {
    values: {
      requestAnimationFrame: plan,
      cancelAnimationFrame: cancel,
      setTimeout: plan,
      clearTimeout: cancel,
    },
    async pass() {
      await settleScreen()
      const due = [...waiting.values()]
      waiting = new Map()
      for (const action of due) action(0)
      await settleScreen()
    },
  }
}
