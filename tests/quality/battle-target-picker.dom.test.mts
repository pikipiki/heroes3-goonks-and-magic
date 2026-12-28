import { render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { expect, it } from 'vitest'

import { targetPickerNodes } from '../../generated/web/battle-target-picker.mjs'
import { renderPreparedNodes } from '../../generated/web/ui/render.mjs'
import { disposeMaterialRoot } from '../../web/ui/mui-runtime.mjs'

it('keeps an unnamed illegal spell target disabled and explains why in French', () => {
  render(createElement('nav'))

  const navigation = screen.getByRole('navigation')
  const target = { x: 230, y: 240, enemy: true, count: 15 }
  const nodes = targetPickerNodes({
    targets: [target],
    picked: target,
    casting: true,
    french: true,
    guidance: {
      actor: null,
      ready: true,
      cells: [],
      shotTargets: [],
      meleeTargets: [],
      spellTargets: [],
      invalidSpellTargets: [target],
      beneficialTargets: [],
      label: '',
    },
  })

  renderPreparedNodes(navigation, nodes)

  const confirm = screen.getByRole('button', {
    name: /Lancer · 1\. × 15.*Sort impossible/u,
  })

  expect(confirm).toHaveProperty('disabled', true)

  disposeMaterialRoot(navigation, false)
})
