import { createRandom, oddValues } from '../../inputs.mjs'

const pieces = [
  "import { read } from '../opfs-worker.js'",
  "import'./startup.mjs';",
  'import("./lazy-assets.mjs")',
  'export * from "./a/b.mjs"',
  "from './style.css'",
  "from './already.mjs?v=1'",
  "import('https://example.org/lib.js')",
  '<script type="module" src="./web/install.mjs"></script>',
  "<script defer src='./engine.js'></script>",
  '<script src="/web/root.mjs">',
  '<link rel="stylesheet" href="./web/mobile.css">',
  "<link href='./theme.css' rel=stylesheet>",
  "@import url('./ui/components.css');",
  "@import '../tokens.css';",
  '@import url( ./forms.css );',
  '@import "https://example.org/theme.css";',
  "url('./art.png')",
  '$& $1 $$',
  '\n',
  ' ',
  'é',
]
const versions = ['abcdef', '', '$1', '$&', '0123456789abcdef']
const names = ['web/a.mjs', 'web/B.mjs', 'web/é.css', 'web/a.css', 'z', '']

function text(random, limit) {
  return Array.from({ length: random.next(limit) }, () =>
    random.pick(pieces),
  ).join(random.pick(['', ' ', '\n']))
}

const rewriting = [
  'versionModuleImports',
  'versionScriptTags',
  'versionStylesheetImports',
]

export default function* versionRuntimeCases() {
  for (const name of rewriting)
    for (const value of oddValues)
      yield [
        `${name} ${String(value)}`,
        (module) => [
          module[name]("from './one.mjs'", value),
          module[name](value, 'v'),
        ],
      ]
  const random = createRandom(17)
  for (let index = 0; index < 20000; index++) {
    const source = text(random, 14)
    const version = random.pick(versions)
    const name = random.pick(rewriting)
    yield [
      JSON.stringify([name, source, version]),
      (module) => module[name](source, version),
    ]
  }
  for (let index = 0; index < 5000; index++) {
    const html = text(random, 4)
    const modules = Array.from({ length: random.next(6) }, () => [
      random.pick(names),
      random.next(2) ? text(random, 3) : Buffer.from(text(random, 3)),
    ])
    yield [
      JSON.stringify([html, modules]),
      (module) => [
        module.createRuntimeVersion(html, modules),
        module.createRuntimeVersion(html, new Map(modules)),
        modules,
      ],
    ]
  }
}
