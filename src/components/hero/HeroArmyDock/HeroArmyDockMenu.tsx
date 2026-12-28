import { useId, useState } from 'react'
import {
  Button,
  Menu,
  MenuItem,
} from '../../../components/material/components.mjs'
import { updateScreen } from '../../../providers/material/runtime.mjs'
import { useMenuPressAfterOpeningTouch } from '../../../components/material/SplitButton/SplitButton.mjs'
import type { MouseEvent, ReactNode } from 'react'
import type {
  HeroArmyDockChoicesProps,
  HeroArmyDockMenuState,
  HeroArmyDockProps,
} from './HeroArmyDock.types'

function ArmyMenuChoices({
  opener,
  open,
  menuId,
  triggerId,
  onDismiss,
  state: { labels, canManage },
  actions,
}: HeroArmyDockChoicesProps): ReactNode {
  const touchPress = useMenuPressAfterOpeningTouch()

  function closeMenu(): void {
    onDismiss(opener)
    opener.focus({ preventScroll: true })
  }

  function chooseEquipment(): void {
    closeMenu()
    actions.onEquipment(opener)
  }

  function chooseManagement(): void {
    closeMenu()
    actions.onManage()
  }

  return (
    <Menu
      anchorEl={opener}
      open={open}
      variant="menu"
      container={opener.parentElement}
      anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      disableRestoreFocus
      disableScrollLock
      transitionDuration={0}
      slotProps={{
        list: {
          id: menuId,
          'aria-labelledby': triggerId,
          className: 'ui-popup-list',
        },
        paper: { className: 'ui-material-menu' },
      }}
      onClose={closeMenu}
      {...touchPress}
    >
      <MenuItem
        component="button"
        type="button"
        className="ui-button"
        data-mui-component="MenuItem"
        title={labels.equipmentTitle}
        data-hero-troop-equipment
        onClick={chooseEquipment}
      >
        {labels.equipment}
      </MenuItem>
      <MenuItem
        component="button"
        type="button"
        className="ui-button"
        data-mui-component="MenuItem"
        data-hero-manage-troops
        disabled={!canManage}
        onClick={chooseManagement}
      >
        {labels.manage}
      </MenuItem>
    </Menu>
  )
}

export function HeroArmyDockMenu({
  state,
  actions,
}: HeroArmyDockProps): ReactNode {
  const menuId = useId()
  const triggerId = useId()
  const { labels } = state
  const [{ anchor, open }, setMenu] = useState<HeroArmyDockMenuState>({
    anchor: null,
    open: false,
  })

  function openMenu(event: MouseEvent<HTMLButtonElement>): void {
    setMenu({ anchor: event.currentTarget, open: true })
  }

  function dismissMenu(opener: HTMLButtonElement): void {
    updateScreen(() => setMenu({ anchor: opener, open: false }))
  }

  return (
    <>
      <Button
        type="button"
        variant="outlined"
        className="ui-button ui-overflow-trigger"
        data-mui-component="Button"
        data-ui-variant="tonal"
        id={triggerId}
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={labels.moreAccessible}
        onClick={openMenu}
      >
        {labels.more}
      </Button>
      {anchor !== null && (
        <ArmyMenuChoices
          opener={anchor}
          open={open}
          menuId={menuId}
          triggerId={triggerId}
          onDismiss={dismissMenu}
          state={state}
          actions={actions}
        />
      )}
    </>
  )
}
