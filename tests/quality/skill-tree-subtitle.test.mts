import { expect, it } from 'vitest'

import { skillTreeSubtitle } from '../../generated/web/skill-tree-subtitle.mjs'

it('preserves skill-tree-subtitle on legacy inputs', () => {
  expect(skillTreeSubtitle('Locked', 'Text')).toEqual('Locked')
  expect(skillTreeSubtitle('', 'Text')).toEqual('Text')
  expect(skillTreeSubtitle(null, 'Text')).toEqual('Text')
  expect(skillTreeSubtitle(undefined, undefined)).toEqual(undefined)
})
