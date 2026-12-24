import { describe, onStage, series } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { settle, stubGlobals } from '../virtual-clock.mjs'

const codes = [undefined, '', 'ABCD-1234', 'NEXT-9999', null]

async function play(module, seed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const requests = []
  const fields = new Set()
  const clipboard = {
    writeText: (code) => {
      journal.push(['write', code])
      return new Promise((resolve, reject) => {
        requests.push(pick([resolve, reject]))
      })
    },
  }
  const restore = stubGlobals({ navigator: next(9) ? { clipboard } : {} })
  try {
    return await onStage('', async (stage) => {
      const widget = module.createHostedCodeCopy(pick([true, false, undefined]))
      stage.append(widget.element)
      const steps = [
        () => widget.setCode(pick(codes)),
        () => widget.setCode(pick(codes)),
        () => void widget.copy(),
        () => void widget.copy(),
        () => requests.splice(next(requests.length || 1), 1)[0]?.('done'),
        () => requests.splice(next(requests.length || 1), 1)[0]?.('done'),
        () => widget.element.remove(),
        () => stage.append(widget.element),
      ]
      for (let step = 0; step < 16; step++) {
        pick(steps)()
        await settle()
        for (const field of widget.element.querySelectorAll('input'))
          fields.add(field)
        journal.push([...fields].map(({ value }) => value))
        journal.push(describe(widget.element), describe(widget.button))
      }
      return journal
    })
  } finally {
    restore()
  }
}

export default () => series(400, play)
