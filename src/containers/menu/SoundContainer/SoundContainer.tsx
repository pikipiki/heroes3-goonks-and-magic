import { MenuButton } from '../../../components/menu/MenuButton/MenuButton'
import { useTranslation } from '../../../hooks/useTranslation'
import { Typography } from '../../../components/material/components.mjs'
import { soundHealth } from '../../../utils/gameMenuTexts'
import type { ReactNode } from 'react'
import type { SoundContainerProps } from './SoundContainer.types'

export function SoundContainer({
  sound,
  game,
  onToggle,
}: SoundContainerProps): ReactNode {
  const translate = useTranslation()
  const { muted, pending, ready } = sound
  const isChanging = pending !== null

  return (
    <>
      <Typography component="h3" variant="h3">
        {translate('sound.title')}
      </Typography>
      <Typography component="p" variant="body2">
        {translate('sound.help')}
      </Typography>
      <MenuButton
        name="sound"
        className="sound-toggle"
        tone="primary"
        label={translate(muted ? 'sound.off' : 'sound.on')}
        accessibleName={translate('sound.name')}
        switchedOn={!muted}
        busy={isChanging}
        disabled={!ready || isChanging}
        onPress={onToggle}
      />
      <Typography
        component="p"
        variant="body2"
        className="audio-health"
        role="status"
      >
        {translate(soundHealth(sound, game))}
      </Typography>
    </>
  )
}
