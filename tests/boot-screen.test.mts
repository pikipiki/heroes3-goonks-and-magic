import { required } from '../src/browser/required-value.mts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createBootHandoff } from '../web/boot-screen.mjs'
import { inlineBootScreen } from '../scripts/boot-screen.mjs'

test('Keep the loader until a native window and two presentation frames, without replaying startup', () => {
  const frames: (() => void)[] = []
  let finished = 0
  const h = createBootHandoff({
    finish: () => finished++,
    schedule: (f) => frames.push(f),
  })

  h.receive({ mode: 'menu' })
  assert.equal(frames.length, 0)
  h.receive({ mode: 'menu', rect: { w: 800, h: 600 } })
  h.receive({ mode: 'menu', rect: { w: 800, h: 600 } })
  assert.equal(frames.length, 1)
  required(frames.shift(), 'boot presentation frame')()
  assert.equal(finished, 0)
  required(frames.shift(), 'boot presentation frame')()
  assert.equal(finished, 1)
  h.receive({ mode: 'map', rect: { w: 800, h: 600 } })
  assert.equal(frames.length, 0)
})
test('Entry styles and boot visibility exist in HTML before any external resource loads', () => {
  for (const body of ['<body>', '<body class="game">']) {
    const html = inlineBootScreen(
      '<html><head></head>' + body + '</body></html>',
    )

    assert(html.includes('data-goonk-boot'))
    assert(html.includes('<style id="goonk-boot-style">'))
    assert(html.includes('background:#120e1c'))
    assert(html.includes('visibility:hidden'))
  }
})
