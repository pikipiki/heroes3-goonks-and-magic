import { expect, it } from 'vitest'

import { offlineShellCacheKey } from '../../generated/web/offline-shell-cache-key.mjs'

const RELEASE_ROOT = 'https://example.test/preview/'
const ESCAPED_DIGEST = 'plus+slash/equals='

it('resolves the shell file within the deployment and encodes the digest', () => {
  const scope = new URL(RELEASE_ROOT)

  const key = offlineShellCacheKey(scope, 'game.html', ESCAPED_DIGEST)

  expect(key).toBe(
    'https://example.test/preview/game.html?sha256=plus%2Bslash%2Fequals%3D',
  )
  expect(scope.href).toBe(RELEASE_ROOT)
})

it('keeps the existing query and fragment while replacing duplicate digests', () => {
  const scope = new URL(RELEASE_ROOT)
  const name = 'game.html?lang=fr&sha256=old&sha256=older#slot'

  const key = offlineShellCacheKey(scope, name, 'new')

  expect(key).toBe(
    'https://example.test/preview/game.html?lang=fr&sha256=new#slot',
  )
})
