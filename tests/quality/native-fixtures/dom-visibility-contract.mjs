import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import {
  additionalHiddenDeclarations,
  isHiddenDeclaration,
  isHiddenStyleText,
} from '../dom-visibility.mjs'

const Parser = createRequire(import.meta.url)('postcss/lib/parser')
const added = (before, after) =>
  additionalHiddenDeclarations(before, after, 'web/controls.css')

function checkStyleText() {
  assert.equal(isHiddenDeclaration('display', 'none'), true)
  assert.equal(isHiddenDeclaration('contentVisibility', 'hidden'), true)
  assert.equal(isHiddenDeclaration('display', 'hidden'), false)
  assert.equal(isHiddenDeclaration('toString', 'hidden'), false)
  assert.equal(isHiddenStyleText('COLOR: red; DISPLAY: NONE;'), true)
  assert.equal(isHiddenStyleText('/* note */ opacity: 0'), false)
  assert.equal(isHiddenStyleText(null), false)
  assert.equal(isHiddenStyleText('display: none; {'), false)
  const failure = new Error('unexpected parser failure')
  const { parse } = Parser.prototype
  Parser.prototype.parse = () => {
    throw failure
  }
  try {
    assert.throws(() => isHiddenStyleText('display: none'), failure)
  } finally {
    Parser.prototype.parse = parse
  }
}

function checkStyleSheets() {
  const hidden = '.menu, .hint { display: none; }'
  assert.deepEqual(added(hidden, `${hidden} .other { display: grid; }`), [])
  assert.deepEqual(added(hidden, '.hint { display: none; }'), [])
  assert.equal(added(hidden, hidden + hidden).length, 1)
  assert.equal(added(hidden, '.menu, .other { display: none; }').length, 1)
  assert.equal(
    added(hidden, ':is(.menu, .menu *) { display: none; }').length,
    1,
  )
  assert.deepEqual(
    added(
      '#app[data-mode="a,b"]:is([data-mode=map], [data-mode=town]) > :is(.title, .tools) { display: none; }',
      '#app[data-mode="a,b"][data-mode=town] > :is(.title) { display: none; }',
    ),
    [],
  )
  const [root, nested] = added(
    '',
    'display: none;\n@media (min-width: 20px) { .panel { visibility: hidden; } }',
  )
  assert.deepEqual([root.scope, root.line], ['', 1])
  assert.equal(nested.scope, '@media (min-width: 20px) › .panel')
  assert.equal(nested.property, 'visibility: hidden')
}

const checks = { text: checkStyleText, sheets: checkStyleSheets }
const part = process.argv[2]
checks[part]()
console.log(`PASS dom-visibility ${part}`)
