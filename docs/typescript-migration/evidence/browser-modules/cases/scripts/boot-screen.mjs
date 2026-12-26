import { createRandom } from '../../inputs.mjs'

const pieces = [
  '<body>',
  '<body class="dark">',
  '<BODY>',
  '<body',
  '<bodyx>',
  '>',
  '</head>',
  '</HEAD>',
  '<head>',
  '\n',
  '$1',
  '$&',
  ' id="a" ',
  'text',
]

export default function* bootScreenCases() {
  const random = createRandom(29)
  for (let index = 0; index < 5000; index++) {
    const html = Array.from({ length: random.next(9) }, () =>
      random.pick(pieces),
    ).join('')
    yield [JSON.stringify(html), (module) => module.inlineBootScreen(html)]
  }
}
