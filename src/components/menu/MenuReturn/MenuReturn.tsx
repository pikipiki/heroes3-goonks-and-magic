import { Stack } from '../../../components/material/components.mjs'
import { MenuButton } from '../MenuButton/MenuButton'
import type { ReactNode } from 'react'
import type { MenuReturnProps } from './MenuReturn.types'

export function MenuReturn({
  label,
  barRef,
  onReturn,
}: MenuReturnProps): ReactNode {
  return (
    <Stack
      ref={barRef}
      component="footer"
      direction="row"
      spacing={1}
      useFlexGap
      className="game-menu-return ui-action-dock"
    >
      <MenuButton name="back" label={label} tone="back" onPress={onReturn} />
    </Stack>
  )
}
