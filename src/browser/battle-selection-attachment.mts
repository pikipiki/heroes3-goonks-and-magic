const ATTACHMENT_APPEND = 'append'
const ATTACHMENT_REMOVE = 'remove'
const ATTACHMENT_KEEP = 'keep'

export function battleSelectionAttachment(
  width: number,
  height: number,
  connected: boolean,
): 'append' | 'remove' | 'keep' {
  const isLandscape = width > height

  if (isLandscape) {
    if (!connected) {
      return ATTACHMENT_APPEND
    }

    return ATTACHMENT_KEEP
  }

  if (connected) {
    return ATTACHMENT_REMOVE
  }

  return ATTACHMENT_KEEP
}
