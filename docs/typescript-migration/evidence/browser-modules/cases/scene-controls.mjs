import { describe, onStage, series } from '../dom-inputs.mjs'
import { combinations, createRandom, sample } from '../inputs.mjs'

const modes = [
  'battle',
  'map',
  'fort',
  'town',
  'market',
  'hero',
  'hero-exchange',
  'online-lobby',
  'dialog',
  'menu',
  undefined,
]
const views = {
  mobileOnline: ['', 'true'],
  marketView: ['classic', 'mobile'],
  heroView: ['classic', 'mobile'],
  exchangeView: ['classic', 'mobile'],
  dialogPresentation: ['', 'info'],
  mobileTavern: [''],
}
const scene = `<h1 class="mobile-title">Title</h1>
<button class="hero-mobile-switch">Hero</button>
<div class="scene-tools"><button data-ui="zoom-out">-</button><button data-ui="zoom-in">+</button><button class="map-center">o</button><button class="map-castle">c</button></div>
<p class="scene-hint">Hint</p>`

function play(module, seed) {
  const random = createRandom(seed)
  return onStage(scene, (stage) => {
    const rootSize = { width: 0, height: 0 }
    const controls = module.createSceneControls({ root: stage, rootSize })
    const journal = [describe(stage)]
    for (let step = 0; step < 10; step++) {
      for (const name of Object.keys(views)) delete stage.dataset[name]
      Object.assign(stage.dataset, sample(views, random))
      rootSize.width = random.pick([320, 640])
      rootSize.height = random.pick([320, 640])
      if (!random.next(3)) controls.setResources(!!random.next(2))
      controls.update({ mode: random.pick(modes) })
      journal.push(describe(stage))
    }
    return journal
  })
}

export default function* sceneControlCases() {
  const random = createRandom(9)
  for (const mode of modes)
    for (const layout of combinations({
      portrait: [true, false],
      resources: [true, false],
    }))
      for (let turn = 0; turn < 40; turn++) {
        const root = { dataset: sample(views, random) }
        yield [
          `${mode} ${turn}`,
          (module) => module.sceneControlVisibility(root, { mode }, layout),
        ]
      }
  yield* series(300, play)
}
