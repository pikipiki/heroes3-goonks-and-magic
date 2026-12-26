import type { ReactNode } from 'react'
import type { CommanderSkillIconProps } from './CommanderSkillIcon.types'

const ICON_SIZE = 20

export function CommanderSkillIcon({
  artworkUrl,
}: CommanderSkillIconProps): ReactNode {
  return (
    <img
      className="tree-skill-icon"
      src={artworkUrl}
      width={ICON_SIZE}
      height={ICON_SIZE}
      alt=""
    />
  )
}
