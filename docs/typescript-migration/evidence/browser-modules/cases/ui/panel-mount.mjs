import '../../dom-environment.mjs'
import { describe, onStage, releaseScreen, series } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'

const page =
  '<main><i></i><section aria-label="Orders"><button type="button">Confirm</button></section><b></b></main>'

function play(module, seed) {
  const random = createRandom(seed)
  return onStage(page, (stage) => {
    const container = stage.querySelector('main')
    const panel = stage.querySelector('section')
    if (random.next(3) === 0) panel.remove()
    const mount = module.createPanelMount(panel, container)
    const journal = [Object.keys(mount), mount.mounted, describe(stage)]
    const actions = [
      () => mount.show(),
      () => mount.hide(),
      () => mount.toggle(true),
      () => mount.toggle(false),
      () => mount.toggle(random.pick([0, 1, '', 'yes', null, undefined])),
      () => container.append(document.createElement('hr')),
      () => container.firstElementChild?.remove(),
      () => panel.toggleAttribute('hidden'),
    ]
    for (let step = 0; step < 12; step++) {
      journal.push(random.pick(actions)() === undefined, mount.mounted)
      journal.push(panel.isConnected, describe(stage))
    }
    return journal
  })
}

export default function* panelMountCases() {
  yield [
    'no panel',
    (module) => module.createPanelMount(null, document.createElement('main')),
  ]
  yield [
    'no container',
    (module) =>
      module.createPanelMount(document.createElement('section'), null),
  ]
  yield* series(400, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
