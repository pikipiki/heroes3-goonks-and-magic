import React, { createElement, useState, useRef } from 'react'
import Button from '@mui/material/Button'
import ButtonGroup from '@mui/material/ButtonGroup'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import { isPointerClick } from '../../../browser/touch-geometry.mjs'
import type { MouseEvent, PointerEvent } from 'react'
import type {
  MenuPressHandlers,
  SplitButtonProps,
  SplitButtonOption,
} from './SplitButton.types.mjs'

export function useMenuPressAfterOpeningTouch(): MenuPressHandlers {
  const pressed = useRef(false)

  function onPointerDownCapture(_event: PointerEvent<HTMLElement>): void {
    pressed.current = true
  }

  function onClickCapture(event: MouseEvent<HTMLElement>): void {
    if (isPointerClick(event.nativeEvent) && !pressed.current) {
      event.stopPropagation()
    }

    pressed.current = false
  }

  return { onPointerDownCapture, onClickCapture }
}

function renderOptions(
  options: readonly SplitButtonOption[],
  value: SplitButtonProps['value'],
  chooseOption: (option: SplitButtonOption) => void,
): React.ReactElement[] {
  return options.map((option, index) => {
    function selectOption(): void {
      chooseOption(option)
    }

    return createElement(
      MenuItem,
      {
        key: option.value ?? index,
        selected: option.value === value,
        disabled: Boolean(option.disabled),
        onClick: selectOption,
      },
      option.label,
    )
  })
}

function joinClasses(
  baseClass: string,
  extraClass: string | undefined,
): string {
  return extraClass ? `${baseClass} ${extraClass}` : baseClass
}

export function SplitButton({
  children,
  options = [],
  value,
  onConfirm,
  onSelect,
  disabled = false,
  menuLabel = 'Choose option',
  className = '',
  confirmProps = {},
  ...props
}: SplitButtonProps): React.ReactElement {
  const [open, setOpen] = useState(false)
  const groupRef = useRef<HTMLDivElement | null>(null)
  const menuPress = useMenuPressAfterOpeningTouch()
  const classes = joinClasses('ui-split-button', className)

  function chooseOption(option: SplitButtonOption): void {
    setOpen(false)
    onSelect?.(option.value, option)
  }

  function toggleMenu(): void {
    setOpen((previous) => !previous)
  }

  function closeMenu(): void {
    setOpen(false)
  }

  return createElement(
    React.Fragment,
    null,
    createElement(
      ButtonGroup,
      {
        ...props,
        ref: groupRef,
        variant: 'contained',
        disableElevation: true,
        className: classes,
      },
      createElement(
        Button,
        {
          ...confirmProps,
          className: joinClasses(
            'ui-split-button__action',
            confirmProps.className,
          ),
          disabled,
          onClick: onConfirm,
        },
        children,
      ),
      createElement(
        Button,
        {
          type: 'button',
          className: 'ui-split-button__toggle',
          disabled: options.length === 0,
          'aria-label': menuLabel,
          'aria-haspopup': 'menu',
          'aria-expanded': open ? 'true' : 'false',
          onClick: toggleMenu,
        },
        '▾',
      ),
    ),
    createElement(
      Menu,
      {
        anchorEl: groupRef.current,
        open: open && groupRef.current !== null,
        onClose: closeMenu,
        ...menuPress,
        anchorOrigin: { vertical: 'top', horizontal: 'right' },
        transformOrigin: { vertical: 'bottom', horizontal: 'right' },
      },
      renderOptions(options, value, chooseOption),
    ),
  )
}
