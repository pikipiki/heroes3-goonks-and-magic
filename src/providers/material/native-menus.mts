import MuiBox from '@mui/material/Box'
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
import type { RuntimeMaterialMenu } from './runtime.types.mjs'

const OPTION_IMAGE_SIZE = 20
const MENU_MIN_HEIGHT = 48
const MENU_VIEWPORT_GAP = 16
const MENU_MIN_WIDTH = 208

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
  function selectMaterialOption(event: SelectChangeEvent<string>): void {
    onChange(event.target.value)
  }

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
        onChange: selectMaterialOption,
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
                  MuiBox,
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
                  nativeElement(MuiBox, {
                    component: 'img',
                    src: option.icon,
                    alt: '',
                    width: OPTION_IMAGE_SIZE,
                    height: OPTION_IMAGE_SIZE,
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

function menuUpperHeight(anchor: HTMLButtonElement): string {
  const maxHeight = Math.max(
    MENU_MIN_HEIGHT,
    anchor.getBoundingClientRect().top - MENU_VIEWPORT_GAP,
  )

  return `${maxHeight}px`
}

function menuPaperOptions(anchor: HTMLButtonElement, above: boolean): object {
  const style = above
    ? { '--ui-menu-available-height': menuUpperHeight(anchor) }
    : undefined
  const menuDimensions = {
    minWidth: MENU_MIN_WIDTH,
    maxWidth: 'calc(100vw - 16px)',
    maxHeight: 'min(320px,calc(100dvh - 16px))',
  }

  return { className: 'ui-material-menu', style, sx: menuDimensions }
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
): RuntimeMaterialMenu {
  let list: HTMLElement | null = null,
    open = false

  function elementRef(node: HTMLElement | null): void {
    if (node) {
      list = node
    }
  }

  function update(): void {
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
            ref: elementRef,
            role,
            'aria-label': typeof label === 'function' ? label() : label,
            className: 'ui-popup-list',
          },
          paper: menuPaperOptions(anchor, above),
        },
      }),
    )
  }

  function readList(): HTMLElement | null {
    return list
  }

  function show(): void {
    open = true
    update()
  }

  function close(): void {
    open = false
    update()
  }

  function dispose(): void {
    disposeMaterialRoot(host, false)
  }

  update()
  const menu: RuntimeMaterialMenu = { list, show, close, dispose }
  Object.defineProperty(menu, 'list', {
    get: readList,
    enumerable: true,
    configurable: true,
  })

  return menu
}
