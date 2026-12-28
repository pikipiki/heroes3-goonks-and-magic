const RELEASE_META_OPENING = '<meta name="goonk-release" content="'
const RELEASE_META_CLOSING = '">'
export function hasExpectedOfflineHtmlRelease(source, version) {
  const expectedMarker = `${RELEASE_META_OPENING}${version}${RELEASE_META_CLOSING}`
  return source.includes(expectedMarker)
}
