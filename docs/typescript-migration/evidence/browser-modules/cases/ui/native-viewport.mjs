import '../../dom-environment.mjs'
import { onStage, releaseScreen, series } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'

const page =
  '<div data-place="home"><i>1</i><canvas></canvas><i>2</i></div><div data-place="one"></div><div data-place="two"><b>3</b></div>'

function play(module, seed) {
  const random = createRandom(seed)
  return onStage(page, (stage) => {
    const native = random.next(8) ? stage.querySelector('canvas') : null
    const className = random.pick([undefined, '', 'frame', ' frame  wide\n'])
    const viewport = module.createNativeViewport(
      native,
      random.next(4) ? { className } : undefined,
    )
    const places = [...stage.children]
    const journal = [Object.keys(viewport), viewport.element]
    for (let step = 0; step < 10; step++) {
      const action = random.next(6)
      const place = random.pick(places)
      if (action < 3) journal.push(viewport.mount(place))
      else if (action === 3) journal.push(viewport.restore())
      else if (action === 4) journal.push(viewport.mount(null))
      else if (place.isConnected) place.remove()
      else stage.append(place)
      const { element } = viewport
      journal.push(
        stage.innerHTML,
        places.map((entry) => entry.innerHTML),
        element?.outerHTML,
        element?.isConnected,
      )
    }
    return journal
  })
}

export default function* nativeViewportCases() {
  yield ['no canvas', (module) => module.createNativeViewport().mount(null)]
  yield ['null', (module) => module.createNativeViewport(null, null)]
  yield* series(400, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
