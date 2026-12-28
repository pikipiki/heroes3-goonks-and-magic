export function selectHeroHirePreview(tabId, previews) {
  const preview = previews[tabId]
  if (preview) {
    return preview
  }
  return undefined
}
