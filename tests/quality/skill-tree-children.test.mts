import { expect, it } from 'vitest'

import { skillTreeChildren } from '../../generated/web/skill-tree-children.mjs'

it('preserves skill-tree-children on legacy inputs', () => {
  expect(
    skillTreeChildren(
      [
        { id: 1 },
        { id: 2, parentId: 1 },
        { id: 3, parentId: 0 },
        { id: 4, parentId: 99 },
      ],
      null,
      new Set([0, 1, 2, 3, 4]),
      new Set([4]),
    ),
  ).toEqual([{ id: 1 }, { id: 3, parentId: 0 }])
  expect(
    skillTreeChildren(
      [{ id: 1 }, { id: 2, parentId: 1 }, { id: 3, parentId: 0 }],
      1,
      new Set([1, 2, 3]),
      new Set(),
    ),
  ).toEqual([{ id: 2, parentId: 1 }])
  expect(
    skillTreeChildren(
      [{ id: 'A', parentId: 'A' }],
      'A',
      new Set(['A']),
      new Set(['A']),
    ),
  ).toEqual([])
})
