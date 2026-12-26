import '../../dom-environment.mjs'
import { onStage, series } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'

const pages = [
  '<section><header>A</header><div class="hero-primary">B</div><p>C</p></section>',
  '<section><header>A</header><p>C</p><div class="hero-primary">B</div></section>',
  '<section><header>A<div class="hero-primary">B</div></header></section>',
  '<section><header>A</header><p><b class="hero-primary">B</b></p></section>',
  '<section><header>A</header><p>C</p></section>',
  '<section><p>C</p><header class="ui-hero-summary">A</header>\n<div class="hero-primary">B</div><div class="hero-primary">D</div></section>',
]

function play(module, seed) {
  const random = createRandom(seed)
  const inside = random.next(3)
  const page = random.pick(pages)
  const markup = inside ? `<div id="mobile-viewport">${page}</div>` : page
  return onStage(markup, (stage) => {
    const root = stage.querySelector('section')
    const viewport = inside ? stage.firstElementChild : root
    const size = { width: 0, height: 0 }
    Object.defineProperties(viewport, {
      clientWidth: { get: () => size.width },
      clientHeight: { get: () => size.height },
    })
    const journal = []
    for (let step = 0; step < 8; step++) {
      size.width = random.pick([320, 640])
      size.height = random.pick([320, 640])
      const header = random.next(6)
        ? stage.querySelector('header')
        : random.pick([null, undefined])
      journal.push(module.useHeroSummary(root, header), stage.innerHTML)
    }
    return journal
  })
}

export default function* heroSummaryCases() {
  yield ['no page', (module) => module.useHeroSummary(null, null)]
  yield* series(600, play)
}
