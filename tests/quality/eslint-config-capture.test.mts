import { expect, test, vi } from 'vitest'
import { ignoredConfigAlias } from '../../tools/migration-harness/child-coverage-merge/eslint-config-alias.mts'

test('rejects a match without the captured file URL before checking its binding', () => {
  const match = /config/u.exec('config')
  const bound = vi.fn(() => true)
  const capture = vi.spyOn(RegExp.prototype, 'exec')

  try {
    capture.mockReturnValueOnce(match)

    expect(() => ignoredConfigAlias('config', bound)).toThrow(
      'Missing configuration URL',
    )
    expect(bound).not.toHaveBeenCalled()
  } finally {
    capture.mockRestore()
  }
})
