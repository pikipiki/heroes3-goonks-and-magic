import { expect, it } from 'vitest'
import { armySlotMarkup } from '../../generated/web/hero-equipment.mjs'

it('formats a native army slot without a browser and escapes the creature name', () => {
  const markup = armySlotMarkup(1, { name: 'R&D <Scout>', count: 7 })

  expect(markup).toContain('aria-label="R&amp;D &lt;Scout&gt; × 7"')
  expect(markup).toContain('>R&amp;D &lt;Scout&gt;</span>')
  expect(markup).toContain('aria-pressed="false"')
})
