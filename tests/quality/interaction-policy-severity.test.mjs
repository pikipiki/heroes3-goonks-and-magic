import { expect, it, vi } from 'vitest'

vi.mock('eslint-plugin-testing-library', () => ({
  default: {
    configs: {
      'flat/react': {
        rules: {
          'testing-library/example': ['warn', { check: true }],
        },
      },
    },
  },
}))

import { interactionPolicy } from './test-interaction-policy.mjs'

it('promotes a future plugin warning with options without dropping its options', () => {
  expect(interactionPolicy[0].rules['testing-library/example']).toEqual([
    'error',
    { check: true },
  ])
})
