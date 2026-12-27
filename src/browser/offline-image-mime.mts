const IMAGE_MIME_BY_EXTENSION: ReadonlyMap<string, string> = new Map([
  ['png', 'image/png'],
  ['webp', 'image/webp'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['bmp', 'image/bmp'],
])

export function offlineImageMime(pathname: string): string | undefined {
  const finalDotIndex = pathname.lastIndexOf('.')
  const finalSuffix = pathname.slice(finalDotIndex + 1)
  const normalizedSuffix = finalSuffix.toLowerCase()

  return IMAGE_MIME_BY_EXTENSION.get(normalizedSuffix)
}
