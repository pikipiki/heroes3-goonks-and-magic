import { registerHooks } from 'node:module'

const comparator = new URL('../compare-screen-matrix.mjs', import.meta.url).href
const fixture = new URL('./screen-matrix-capture-fixture.mjs', import.meta.url)
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      context.parentURL === comparator &&
      specifier.endsWith('/screen-capture-process.mjs')
    ) {
      return { shortCircuit: true, url: fixture.href }
    }
    return nextResolve(specifier, context)
  },
})
