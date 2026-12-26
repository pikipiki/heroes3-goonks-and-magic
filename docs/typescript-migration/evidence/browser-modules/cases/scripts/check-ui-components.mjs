import { createRandom } from '../../inputs.mjs'

const paths = [
  'web/new-screen.mjs',
  'web/town/panel.mjs',
  'web/ui/new-component.mjs',
  'web/mobile.css',
  'web/panel.js',
  'src/screens/Army.tsx',
  'src/screens/Army.jsx',
  'src/browser/army.mts',
  'src/browser/army.cts',
  'src/ui/Army.tsx',
  'src/ui/theme.mjs',
  'src/ui/heroes-kit.mjs',
  'src/ui/fitted-text.jsx',
  'src/ui/game/army.jsx',
  'src/ui/game/deep/army.tsx',
  'src/ui/game.css',
  'docs/design-prototypes/material3/design-system.mjs',
  'docs/design-prototypes/material3/component-inventory.mjs',
  'docs/design-prototypes/material3/game-component-examples.jsx',
  'docs/design-prototypes/material3/other.mjs',
  'tests/screen.test.mjs',
  'x/web/new-screen.mjs',
  '',
]
const libraries = [
  'material-components',
  'components',
  'primitives',
  'screen',
  'action-dock',
  'menu',
  'heroes-kit',
  'game-components',
  'other',
]
const extensions = ['', '.mjs', '.mts', '.js', '.tsx', '.css']
const pieces = [
  "document.createElement('button')",
  'document.createElement( "button" )',
  "document.createElement('section')",
  "createElement('dialog')",
  "createUIElement('button')",
  "h('div',null)",
  'h(Button)',
  'panel.innerHTML=',
  'panel.innerHTML  = ',
  'panel.insertAdjacentHTML(',
  '<button>',
  '<button ',
  '<header',
  '<footer>',
  '<dialog',
  '<form>',
  '<forms>',
  '<section>',
  '<Box>',
  '<Box component="button">',
  "component: 'input'",
  "component='section'",
  '<br/>',
  'color:red!important',
  'color:red ! IMPORTANT;',
  '!importantly',
  'const count=3;',
  '\n',
  ' ',
  '"',
]

const library = (random) =>
  `from ${random.pick(["'", '"', ''])}${random.pick(['./ui/', '../ui/', './', '../../ui/'])}${random.pick(libraries)}${random.pick(extensions)}${random.pick(["'", '"'])}`

const source = (random) =>
  Array.from({ length: random.next(6) }, () =>
    random.next(6) ? random.pick(pieces) : library(random),
  ).join('')

const checks = [
  'violations',
  'muiOnlyViolations',
  'nativeActionViolations',
  'importantViolations',
]

export default function* checkUiComponentCases() {
  const random = createRandom(33)
  for (let index = 0; index < 20_000; index++) {
    const text = source(random)
    const file = random.pick(paths)
    yield [
      JSON.stringify([file, text]),
      (module) => [
        module.requiresUiLibrary(file, text),
        module.importsUiLibrary(text),
      ],
    ]
    const sources = Object.fromEntries(
      Array.from({ length: random.next(6) }, () => [
        random.pick(paths),
        source(random),
      ]),
    )
    const check = random.pick(checks)
    yield [
      check + JSON.stringify(sources),
      (module) => {
        const reads = []
        const found = module[check](Object.keys(sources), (name) => {
          reads.push(name)
          return sources[name]
        })
        return [found, reads]
      },
    ]
  }
}
