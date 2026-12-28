import { Button } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { MenuButtonProps, MenuButtonTone } from './MenuButton.types'

const TONE_CLASSES: Readonly<Record<MenuButtonTone, string>> = {
  choice: 'ui-button',
  primary: 'primary ui-button',
  back: 'ui-button back-button',
}

export function MenuButton({
  name,
  label,
  accessibleName,
  tone = 'choice',
  className = '',
  switchedOn,
  busy,
  disabled = false,
  focused = false,
  buttonRef,
  onPress,
}: MenuButtonProps): ReactNode {
  const isPrimary = tone === 'primary'

  return (
    <Button
      ref={buttonRef ?? null}
      type="button"
      variant={isPrimary ? 'contained' : 'outlined'}
      className={`${className} ${TONE_CLASSES[tone]}`.trim()}
      data-ui-variant={isPrimary ? 'filled' : 'tonal'}
      data-menu={name}
      role={switchedOn === undefined ? undefined : 'switch'}
      aria-checked={switchedOn}
      aria-label={accessibleName}
      aria-busy={busy}
      autoFocus={focused}
      disabled={disabled}
      onClick={onPress}
    >
      {label}
    </Button>
  )
}
