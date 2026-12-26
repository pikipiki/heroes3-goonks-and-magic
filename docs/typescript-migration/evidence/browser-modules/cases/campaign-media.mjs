import { campaignMedia } from '../../../../../web/campaign-media-data.mjs'
import { campaignMovieMedia } from '../../../../../web/campaign-movie-data.mjs'
import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { createRandom, oddValues } from '../inputs.mjs'
import { settle } from '../virtual-clock.mjs'

const keys = [...Object.keys(campaignMedia), ...Object.keys(campaignMovieMedia)]

const show = (picture) => (module) =>
  onStage('', (stage) => {
    const button = module.campaignMediaPicture(picture)
    if (button) stage.append(button)
    return button && describe(stage)
  })

async function play(module, seed, address) {
  const random = createRandom(seed)
  const { pick } = random
  speak(random)
  return onStage('<input>', async (stage) => {
    const journal = []
    const steps = [
      () => {
        const picture = {
          mediaKey: pick(keys),
          hint: pick(['', 'Hint', undefined]),
          label: pick(['', 'Label', undefined]),
        }
        stage.append(module.campaignMediaPicture(picture))
      },
      () => speak(random),
      () => {
        const [...buttons] = stage.querySelectorAll('button')
        if (buttons.length) send(pick(buttons), 'click')
      },
      () => {
        const close = document.querySelector('[data-close]')
        if (close) send(close, 'click')
      },
      () => document.querySelector('dialog')?.close(),
      () => module.closeCampaignMediaViewer(),
      () => stage.querySelector('button')?.remove(),
    ]
    steps[0]()
    for (let step = 0; step < 12; step++) {
      pick(steps)()
      await settle()
      journal.push(describe(document.body))
    }
    module.closeCampaignMediaViewer()
    await settle()
    await releaseScreen(address)
    return journal
  })
}

export default function* campaignMediaCases() {
  for (const mediaKey of [
    ...keys,
    ...oddValues.filter((key) => key !== '__proto__' && key !== 'constructor'),
  ])
    yield [
      `picture ${String(mediaKey)}`,
      show({ mediaKey, hint: 'A "hint"', label: 'Label' }),
    ]
  yield ['picture without key', show({})]
  yield* series(150, play)
}
