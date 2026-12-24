import { describe, releaseScreen, series } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { playScreen, takeSteps } from '../screen-play.mjs'

const units = [
  { name: 'Angel & <1>', count: 4 },
  { name: 'Pikeman', count: 1200 },
  {},
]
const row = (diff, highlight) => ({
  label: `Row <${diff}>`,
  candidateDisplay: '1 & 2',
  targetDisplay: '<3>',
  diff,
  ...(highlight === undefined ? {} : { highlight }),
})
const adviceFields = {
  action: ['merge', 'add', 'swap'],
  why: ['Because <it> wins', ''],
  targetUnit: [...units, null],
  comparison: [[], [row('better', true), row('worse'), row('equal', false)]],
  teamNotes: [
    [],
    ['good', 'warn', 'neutral'].map((kind) => ({ kind, text: `<${kind}>` })),
  ],
}
const points = [
  [50, 50],
  [9, 50],
  [10, 20],
  [110, 100],
  [111, 50],
  [50, 19],
  [50, 101],
]

function play(module, seed, address) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  return playScreen('', async ({ stage, journal }) => {
    const draw = () => ({
      unit: pick(units),
      advice: {
        verdict: pick(['recommended', 'neutral', 'not-recommended']),
        headline: pick(['Stronger', '<Weaker>']),
        ...sample(adviceFields, random),
      },
    })
    journal.push(
      module.adviceTriggerMarkup({
        ...draw(),
        ...sample(
          { attrs: ['data-x="1"', ''], extraClass: ['extra', ''] },
          random,
        ),
      }),
    )
    let dialog
    const open = () => {
      dialog = module.openCreatureAdviceDialog({
        container: stage,
        ...draw(),
        fr: pick([true, false]),
        ...sample(
          {
            select: [
              null,
              { label: 'Take <it>', onSelect: () => journal.push('selected') },
            ],
            belowTop: [true, false],
          },
          random,
        ),
      })
      journal.push(dialog === stage.lastElementChild, describe(stage))
    }
    const inDialog = (action) => () => (dialog.isConnected ? action() : open())
    const point = (type) =>
      inDialog(() => {
        const [clientX, clientY] = pick(points)
        const event = new MouseEvent(type, { clientX, clientY, bubbles: true })
        pick([dialog, dialog, dialog.querySelector('h1')]).dispatchEvent(event)
        journal.push(dialog.isConnected, dialog.returnValue)
      })
    open()
    await takeSteps(9, random, [
      () => next(3) || open(),
      point('pointerdown'),
      point('pointerdown'),
      point('pointerup'),
      point('pointerup'),
      inDialog(() => {
        pick([...dialog.querySelectorAll('button,p,th')]).click()
        journal.push(dialog.isConnected, dialog.returnValue, describe(stage))
      }),
      inDialog(() => {
        const extra = document.createElement('button')
        if (next(2)) extra.setAttribute('data-advice-select', '')
        dialog.append(extra)
        extra.click()
        journal.push(dialog.isConnected)
      }),
    ])
    dialog.remove()
    await releaseScreen(address)
  })
}

export default function* creatureAdviceCases() {
  yield* series(700, play)
}
