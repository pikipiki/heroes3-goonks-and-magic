import { dialogCases } from '../../dialog-inputs.mjs'

const kinds = [
  'data-hero-tab="worn"',
  'data-hero-tab="bag"',
  'data-hero-tab="skills"',
  'data-hero-tab=""',
  'data-hero-classic',
  'data-hero-source-rebalance',
  'data-other',
]

const buttonMarkup = ({ next, pick }) =>
  `<button type="button" ${pick(kinds)} ${pick(['', 'aria-pressed="true"', 'aria-pressed="false"'])} ${pick(['', '', 'disabled'])}> Page ${next(4)} </button>`

const buttonIn = (nav, { pick }) => pick([...nav.querySelectorAll('button')])

const changes = [
  (button) => (button.disabled = !button.disabled),
  (button) => button.remove(),
  (button) => (button.textContent = ' Renamed '),
  (button) => button.setAttribute('aria-pressed', 'true'),
  (button) => button.setAttribute('aria-pressed', 'false'),
]

const scenario = {
  markup:
    '<nav class="hero-bag-tabs ui-tabs ui-action-dock" role="tablist"></nav>',
  create(module, { stage, note, random }) {
    const nav = stage.querySelector('nav')
    nav.addEventListener('click', ({ target }) => {
      const button = target.closest('button')
      if (button) note('click', button.outerHTML)
    })
    nav.addEventListener('change', ({ target }) => note('change', target.value))
    return {
      add: () => nav.insertAdjacentHTML('beforeend', buttonMarkup(random)),
      draw: () => module.useHeroNavigation(nav),
      change: () => {
        const button = buttonIn(nav, random)
        if (button) random.pick(changes)(button)
      },
      finish: () => {
        nav.replaceChildren()
        module.useHeroNavigation(nav)
      },
    }
  },
  start: (page) => [page.add, page.add, page.add, page.draw],
  finish: (page) => page.finish(),
  steps: (page) => [
    () => page.add(),
    () => page.draw(),
    () => page.draw(),
    () => page.change(),
    () => page.change(),
  ],
}

const series = dialogCases(300, scenario)

function* heroNavigationCases() {
  yield ['no page', (module) => module.useHeroNavigation(null)]
  yield ['no value', (module) => module.useHeroNavigation()]
  yield* series()
}

export default Object.assign(heroNavigationCases, { apart: true })
