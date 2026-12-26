const EMPTY_DESCRIPTION = /^(Empty slot|Emplacement libre) (#[0-9]+)$/u
const UNIT_DESCRIPTION = /^(.+) × ([0-9]+)$/u

function escapeName(label: string): string {
  return label.replace(/[|\\{}()[\]^$+*?.]/gu, '\\$&')
}

export function heroArmySlotName(label: string): RegExp {
  const legacyName = escapeName(label)
  const empty = EMPTY_DESCRIPTION.exec(label)
  if (empty?.[1] && empty[2]) {
    const visibleWord = empty[1] === 'Empty slot' ? 'Empty' : 'Libre'
    const visibleName = empty[2] + ' *' + visibleWord

    return new RegExp('^(?:' + legacyName + '|' + visibleName + ')$', 'u')
  }

  const occupied = UNIT_DESCRIPTION.exec(label)
  if (occupied?.[1] && occupied[2]) {
    const unitName = escapeName(occupied[1])
    const quantity = '× *' + occupied[2] + '(?![0-9])'
    const visibleName = '#[0-9]+.*' + quantity + '.*' + unitName + '.*'

    return new RegExp('^(?:' + legacyName + '|' + visibleName + ')$', 'u')
  }

  return new RegExp('^' + legacyName + '$', 'u')
}
