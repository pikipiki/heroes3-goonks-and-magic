import Box from '@mui/material/Box'
import Select from '../../components/material/UpwardSelect/UpwardSelect.mjs'
import MenuItem from '@mui/material/MenuItem'
import Menu from '@mui/material/Menu'
import { optionLabel } from '../../utils/rendered-nodes.mts'
import { uniqueKeys } from '../../utils/rendered-nodes.mts'
import { nativeElement } from './native-element.mjs'
import { render, disposeMaterialRoot } from './root-mount.mjs'

import type { MaterialSelectOptions } from '../../browser/ui/mui-runtime.mjs'
import type { MaterialMenuOptions } from '../../browser/ui/mui-runtime.mjs'
import type { SelectChangeEvent } from '@mui/material/Select'

export function renderMaterialSelect(
  host: Element,
  {
    select,
    label,
    options,
    value,
    disabled,
    direction,
    onChange,
  }: MaterialSelectOptions,
): void {
  render(
    host,
    nativeElement(
      Select,
      {
        menuDirection: direction,
        value,
        disabled,
        displayEmpty: true,
        fullWidth: true,
        className: 'material-select-trigger',
        inputProps: { 'aria-label': label },
        onChange: (event: SelectChangeEvent<string>) =>
          onChange(event.target.value),
      },
      uniqueKeys(
        options.map((option) =>
          nativeElement(
            MenuItem,
            {
              key: option.value,
              value: option.value,
              disabled: option.disabled,
            },
            option.icon
              ? nativeElement(
                  Box,
                  {
                    component: 'span',
                    className: 'ui-select-option',
                    sx: {
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      minWidth: 0,
                    },
                  },
                  nativeElement(Box, {
                    component: 'img',
                    src: option.icon,
                    alt: '',
                    width: 20,
                    height: 20,
                    sx: { objectFit: 'contain', flexShrink: 0 },
                  }),
                  nativeElement('span', null, optionLabel(option)),
                )
              : optionLabel(option),
          ),
        ),
      ),
    ),
  )
}

function menuPlacement(above: boolean): object {
  if (!above) {
    return {}
  }

  return {
    variant: 'menu',
    anchorOrigin: { vertical: 'top', horizontal: 'right' },
    transformOrigin: { vertical: 'bottom', horizontal: 'right' },
  }
}

export function createMaterialMenu(
  host: Element,
  {
    anchor,
    container,
    role,
    label,
    className,
    onClose,
    placement,
  }: MaterialMenuOptions,
) {
  let list: HTMLElement | null = null,
    open = false
  const ref = (node: HTMLElement | null): void => {
    if (node) list = node
  }
  const update = () => {
    const above = placement === 'top-end'
    const position = menuPlacement(above)
    return render(
      host,
      nativeElement(Menu, {
        ...position,
        open,
        'data-ui-menu-open': String(open),
        anchorEl: anchor,
        container,
        className,
        keepMounted: true,
        transitionDuration: 0,
        onClose,
        slotProps: {
          list: {
            ref,
            role,
            'aria-label': typeof label === 'function' ? label() : label,
            className: 'ui-popup-list',
          },
          paper: {
            className: 'ui-material-menu',
            style: above
              ? {
                  '--ui-menu-available-height':
                    Math.max(48, anchor.getBoundingClientRect().top - 16) +
                    'px',
                }
              : undefined,
            sx: {
              minWidth: 208,
              maxWidth: 'calc(100vw - 16px)',
              maxHeight: 'min(320px,calc(100dvh - 16px))',
            },
          },
        },
      }),
    )
  }
  update()
  return {
    get list() {
      return list
    },
    show() {
      open = true
      update()
    },
    close() {
      open = false
      update()
    },
    dispose() {
      disposeMaterialRoot(host, false)
    },
  }
}
