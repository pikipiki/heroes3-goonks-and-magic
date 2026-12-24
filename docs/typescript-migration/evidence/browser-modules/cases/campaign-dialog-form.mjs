import { campaignMedia } from '../../../../../web/campaign-media-data.mjs'
import { describe, onStage, send, series, speak } from '../dom-inputs.mjs'
import { createRandom, oddValues, sample } from '../inputs.mjs'
import { stubGlobals } from '../virtual-clock.mjs'

const [knownPicture] = Object.keys(campaignMedia)
const texts = ['', 'Hero', 'Wake of Gods — été', 'a\0b', 'x'.repeat(2048)]
const limits = [-2147483649, -2147483648, 2147483647, 2147483648]

function createModel(random) {
  const { next, pick } = random
  const picture = () =>
    sample(
      {
        mediaKey: [knownPicture, 'unknown'],
        rect: [{ x: 1 }, { x: 2 }, null],
        hint: ['A {hint}', ''],
        label: ['Label', ''],
      },
      random,
    )
  const choice = (_, index) => ({
    value: pick([1 << index, index, -1]),
    label: pick(['{First}', '<b>', undefined]),
    hint: pick([undefined, '', 'More {details}']),
  })
  return {
    queryId: next(50),
    kind: pick(['pictures', 'checklist', 'extended', undefined]),
    multiple: pick([true, false, undefined]),
    selection: pick([undefined, null, 0, 2]),
    initial: pick([undefined, null, 1]),
    inputLabel: pick([undefined, '', 'Your {name}']),
    choiceLabel: pick([undefined, '', 'Choose {one}']),
    choices: pick([
      undefined,
      [],
      ...[1, 2, 3].map((length) => Array.from({ length }, choice)),
    ]),
    pictures: pick([
      undefined,
      ...[1, 2, 4].map((length) => Array.from({ length }, picture)),
    ]),
    draft: pick([
      undefined,
      null,
      {},
      { selection: 3, text: 'Draft' },
      { selection: null, text: '' },
    ]),
  }
}

function changeSomething(form, { pick }) {
  const [...fields] = form.querySelectorAll('input')
  if (!fields.length) return
  const field = pick(fields)
  if (field.type === 'text') {
    field.value = pick(texts.slice(0, 3))
    send(field, 'input')
  } else field.click()
}

function play(module, seed) {
  const random = createRandom(seed)
  speak(random)
  return onStage('', (stage) => {
    const model = createModel(random)
    const draft = module.campaignDialogDraft(model)
    const journal = [{ ...draft }]
    const icons = []
    const options = { confirm: () => journal.push('confirm'), icons }
    if (random.next(5)) options.onDraft = (next) => journal.push(next)
    let form
    try {
      form = module.renderCampaignDialogForm(model, draft, options)
    } catch (error) {
      return [journal, error.name]
    }
    stage.append(form)
    const kept = icons.map(({ canvas, rect }) => [canvas.outerHTML, rect])
    for (let step = 0; step < 5; step++) {
      changeSomething(form, random)
      if (!random.next(3)) journal.push(send(form, 'submit'))
      journal.push({ ...draft }, describe(stage))
    }
    return [journal, kept]
  })
}

function createEngine(journal, pointer, fails) {
  const engine = {
    HEAPU8: new Uint8Array(0),
    _malloc: (size) => {
      journal.push(['malloc', size])
      engine.HEAPU8 = new Uint8Array(4096).fill(7)
      return pointer
    },
    _free: (address) => journal.push(['free', address]),
  }
  const receive = (name) => (queryId, selection, address) => {
    const end = engine.HEAPU8.indexOf(0, address)
    const text = new TextDecoder().decode(engine.HEAPU8.slice(address, end))
    journal.push([name, queryId, selection, address, text])
    if (fails) throw new Error('engine stopped')
  }
  engine._vcmiMobileCampaignReply = receive('reply')
  engine._vcmiMobileCampaignDraft = receive('draft')
  return engine
}

function answerWith(answer, { pointer = 32, fails = false, asGlobal } = {}) {
  return (module) =>
    ['sendCampaignDialogReply', 'sendCampaignDialogDraft'].map((name) => {
      const journal = []
      const engine = createEngine(journal, pointer, fails)
      const restore = stubGlobals({ Module: asGlobal ? engine : undefined })
      try {
        const sent = asGlobal
          ? module[name](answer)
          : module[name](answer, engine)
        return [sent, journal]
      } catch (error) {
        return [error.message, journal]
      } finally {
        restore()
      }
    })
}

export default function* campaignFormCases() {
  const valid = { queryId: 17, selection: 4, text: 'été' }
  for (const text of [...texts, 'x'.repeat(2049), 'é'.repeat(1025)])
    yield [`text ${text.length}`, answerWith({ ...valid, text })]
  for (const value of [...oddValues, ...limits, 2 ** 31 - 2])
    for (const name of Object.keys(valid))
      yield [
        `${name} ${String(value)}`,
        answerWith({ ...valid, [name]: value }),
      ]
  yield ['full memory', answerWith(valid, { pointer: 0 })]
  yield ['engine failure', answerWith(valid, { fails: true })]
  yield ['global engine', answerWith(valid, { asGlobal: true })]
  for (const engine of [undefined, null, {}])
    yield [
      `engine ${engine}`,
      (module) => [
        module.sendCampaignDialogReply(valid, engine),
        module.sendCampaignDialogDraft(valid, engine),
      ],
    ]
  yield* series(1200, play)
}
