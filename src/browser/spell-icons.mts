import icons from './spell-icons-data.mjs'

const decoded = new Map<string, HTMLImageElement>()

export const spellIconURL = (spellId: number | string) =>
  icons[Number(spellId)] || `./web/h3-theme/spells/${Number(spellId)}.png`

export function warmSpellIcons() {
  if (typeof Image === 'undefined' || decoded.size) return

  for (const [spellId, address] of Object.entries(icons)) {
    const image = new Image()
    decoded.set(spellId, image)
    image.src = address
    image.decode?.().catch(() => {})
  }
}
