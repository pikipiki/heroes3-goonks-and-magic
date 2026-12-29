import test from 'node:test'
import assert from 'node:assert/strict'
import { fortPreviewSources } from '../web/creature-preview-source.mjs'
test('Fort cards choose the uploaded selected-form preview rather than guessing from dimensions', () => {
  const card = { id: 355, previewKey: 1, preview: { w: 100, h: 120 } },
    detail = { id: 355, previewKey: 2, preview: { w: 100, h: 130 } }
  const selected = new Map([[2, { w: 100, h: 130 }]])
  assert.equal(
    fortPreviewSources([detail, card], selected).findLast((u) => u.id === 355),
    detail,
  )
  assert.equal(
    fortPreviewSources([card, detail], new Map([[1, {}]])).findLast(
      (u) => u.id === 355,
    ),
    card,
  )
  assert.equal(
    fortPreviewSources([card, detail], selected).length,
    2,
    'Keep pending previews until their atlas packet arrives',
  )
  assert.deepEqual(fortPreviewSources([detail]), [detail])
  assert.deepEqual(fortPreviewSources([]), [])
  const sources = [{ id: 354 }, card, detail]
  assert.deepEqual(fortPreviewSources(sources, selected), sources)
  assert.equal(sources.length, 3, 'The native input list remains intact')
})
