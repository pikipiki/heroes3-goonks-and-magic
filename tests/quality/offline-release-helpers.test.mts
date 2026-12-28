import { expect, it } from 'vitest'

import { hasExpectedOfflineHtmlRelease } from '../../generated/web/offline-html-release.mjs'
import { offlineImageMime } from '../../generated/web/offline-image-mime.mjs'

it('matches only the exact stamped release marker on otherwise mutable HTML', () => {
  const page = '<meta name="goonk-release" content="new"><script>0</script>'

  expect(hasExpectedOfflineHtmlRelease(page, 'new')).toBe(true)
  expect(hasExpectedOfflineHtmlRelease(page, 'old')).toBe(false)
  expect(hasExpectedOfflineHtmlRelease(page, '')).toBe(false)
})

it('maps the final image suffix regardless of case', () => {
  expect(offlineImageMime('Mods/settlement.PNG')).toBe('image/png')
  expect(offlineImageMime('Mods/settlement.webp')).toBe('image/webp')
  expect(offlineImageMime('Mods/settlement.JPEG')).toBe('image/jpeg')
  expect(offlineImageMime('Mods/settlement.jpg')).toBe('image/jpeg')
  expect(offlineImageMime('Mods/settlement.bmp')).toBe('image/bmp')
  expect(offlineImageMime('PNG')).toBe('image/png')
})

it('leaves unsupported and empty suffixes out of the installed image catalogue', () => {
  expect(offlineImageMime('Mods/settlement.gif')).toBeUndefined()
  expect(offlineImageMime('Mods/settlement.')).toBeUndefined()
  expect(offlineImageMime('Mods/constructor')).toBeUndefined()
})
