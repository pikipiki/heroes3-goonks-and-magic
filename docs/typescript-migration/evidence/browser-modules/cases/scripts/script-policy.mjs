import { createRandom } from '../../inputs.mjs'

const pieces = [
  '<head>',
  '<HEAD>',
  '</head>',
  '<script>',
  '<script >',
  '<SCRIPT type="module">',
  '<script src="./a.mjs">',
  "<script defer src='./b.mjs' integrity='old'>",
  '<script src = "c.js" integrity="old" integrity="twice">',
  '<script data-src="./no.mjs">',
  '<script src="">',
  '<script src="//cdn.example/x.js">',
  '<script src="HTTPS://cdn.example/x.js">',
  '<script src="http://cdn.example/x.js">',
  '</script>',
  '</script >',
  '</SCRIPT>',
  'console.log(1)',
  'é$&$1',
  '  ',
  '\n',
  '<body>',
  '>',
]
const settings = {
  GOONK_TEST_ORIGIN: ['', 'http://localhost:4173/web/', 'broken'],
  NETLIFY: ['true', 'false'],
  CONTEXT: ['deploy-preview', 'production'],
  REVIEW_ID: ['12', '012', 'x'],
  DEPLOY_ID: ['0123456789abcdef01234567', 'ABC'],
  GOONK_LOBBY_RELAY: ['', 'wss://relay.example:8443/a', 'nothing'],
  GOONK_HOSTED_ENDPOINT: ['https://one.example/path', 'http://one.example', ''],
  GOONK_HOSTED_POOL_ENDPOINT: ['https://one.example', 'https://two.example/'],
}

function environment(random) {
  const env = {}
  for (const [name, values] of Object.entries(settings))
    if (random.next(3)) env[name] = random.pick(values)
  return env
}

const page = (random) =>
  Array.from({ length: random.next(12) }, () => random.pick(pieces)).join('')
const names = (random) =>
  Array.from({ length: random.next(4) }, () =>
    random.pick(['a.js', 'b.js', "'self'"]),
  )

export default function* scriptPolicyCases() {
  const random = createRandom(24)
  for (let index = 0; index < 20_000; index++) {
    const documents = Array.from({ length: random.next(3) }, () => page(random))
    const html = page(random)
    const env = environment(random)
    const listed = names(random)
    const extra = names(random)
    yield [
      JSON.stringify([html, documents, env, listed, extra]),
      [
        (module) => module.bundledScriptSources(listed, env),
        (module) => module.inlineScriptHashes(html),
        (module) => {
          const read = []
          const answer = module.authorizeExternalScripts(html, (source) => {
            read.push(source)
            return source.endsWith('.js') ? source : Buffer.from(source)
          })
          return [answer, read]
        },
        (module) => module.scriptPolicy(documents, listed, extra, env),
        (module) => module.applyScriptPolicy(html, extra.join('$&')),
      ][index % 5],
    ]
  }
  yield [
    'defaults',
    (module) => [
      module.scriptPolicy([]),
      module.scriptPolicy.length,
      module.bundledScriptSources.length,
    ],
  ]
}
