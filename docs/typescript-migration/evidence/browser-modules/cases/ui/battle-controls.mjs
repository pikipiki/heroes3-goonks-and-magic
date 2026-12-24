import { describe, releaseScreen, series, speak } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { playScreen, takeSteps } from '../../screen-play.mjs'
import { createFrames, withoutFocusRing } from '../../steady-screen.mjs'

const commands = [
  'battle-action',
  'defend',
  'target',
  'end-tactics',
  'wait',
  'spell',
  'surrender',
]
const team = ['battle-auto', 'battle-info', 'battle-speed']
const buttons = (names, random) =>
  names
    .filter(() => random.next(5))
    .map(
      (name) =>
        `<button data-ui="${name}" ${random.next(8) ? '' : 'hidden'}>${name}</button>`,
    )
    .join('')
const page = (random) => `<main id="app" data-mode="battle">
${random.next(8) ? `<nav class="mobile-nav">${buttons(commands, random)}</nav>` : ''}
${random.next(4) ? `<div class="battle-team-actions">${buttons(team, random)}</div>` : ''}</main>`

function play(module, seed) {
  const random = createRandom(seed)
  const frames = createFrames()
  const visit = async ({ stage, journal }) => {
    const app = stage.querySelector('#app')
    const nav = app.querySelector('.mobile-nav')
    const use = () => {
      speak(random)
      journal.push(module.useBattleControls(app), describe(stage))
    }
    use()
    await takeSteps(8, random, [
      use,
      () => (app.dataset.mode = random.pick(['battle', 'battle', 'map'])),
      () => nav?.insertAdjacentHTML('beforeend', buttons(commands, random)),
      () => nav && (nav.innerHTML = buttons(commands, random)),
      () => nav?.prepend(document.createElement('p')),
      () => {
        const head = nav?.querySelector('.target-picker-head')
        if (head) head.remove()
        else
          nav?.insertAdjacentHTML(
            'afterbegin',
            '<p class="target-picker-head">Pick</p>',
          )
      },
      () => app.querySelector('.ui-overflow-trigger')?.click(),
      frames.pass,
    ])
    use()
  }
  return playScreen(
    page(random),
    (screen) => withoutFocusRing(() => visit(screen)),
    frames.values,
  )
}

export default function* battleControlsCases() {
  yield* series(200, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
