import React from 'react'
import { useState } from 'react'
import { useRef } from 'react'
import { useCallback } from 'react'
import { useLayoutEffect } from 'react'
import { flushSync } from 'react-dom'
import Button from '@mui/material/Button'
import ButtonGroup from '@mui/material/ButtonGroup'
import Box from '@mui/material/Box'
import MenuItem from '@mui/material/MenuItem'
import Menu from '@mui/material/Menu'
import Tabs from '@mui/material/Tabs'
import useMediaQuery from '@mui/material/useMediaQuery'
import Tab from '@mui/material/Tab'
import Stepper from '@mui/material/Stepper'
import Step from '@mui/material/Step'
import StepButton from '@mui/material/StepButton'
import StepLabel from '@mui/material/StepLabel'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import SvgIcon from '@mui/material/SvgIcon'
import { useMenuPressAfterOpeningTouch } from '../../components/material/SplitButton/SplitButton.mjs'
import type { ReactNodeProps } from '../../utils/rendered-nodes.types.mjs'
import { propsFor } from '../../utils/rendered-nodes.mts'
import { uniqueKeys } from '../../utils/rendered-nodes.mts'
import { nativeElement, requireNativeElement } from './native-element.mjs'
import { elements } from './native-nodes.mjs'

import type { ReactElement, ReactNode } from 'react'
import type { SyntheticEvent } from 'react'
import type { NativeListProps } from './runtime.types.mjs'
import type {
  FieldAttributes,
  NativeListOption,
  NativeSplitProps,
} from './runtime.types.mjs'
import type { NativeAccordionProps } from './runtime.types.mjs'

export function NativeTabs({ props, items }: NativeListProps): ReactElement {
  const landscape = useMediaQuery('(orientation: landscape)'),
    vertical =
      props['data-ui-tabs-vertical'] !== undefined ||
      (props['data-ui-tabs-landscape'] !== undefined && landscape)
  const selected = Math.max(
    0,
    items.findIndex((item) => item.getAttribute('aria-pressed') === 'true'),
  )
  const [value, setValue] = useState(selected)
  useLayoutEffect(() => setValue(selected), [selected])
  const tabProps = {
    ...props,
    className: [props.className, vertical ? 'ui-vertical-tabs' : '']
      .filter(Boolean)
      .join(' '),
  }
  return nativeElement(
    Tabs,
    {
      ...tabProps,
      key: vertical ? 'vertical' : 'horizontal',
      component: 'nav',
      value,
      orientation: vertical ? 'vertical' : 'horizontal',
      variant: vertical ? 'standard' : 'fullWidth',
      onChange: (_event: SyntheticEvent, next: number) => setValue(next),
    },
    items.map((item, index) => {
      const native = propsFor(item)
      if (typeof native.className === 'string')
        native.className = native.className
          .split(/\s+/)
          .filter((classToken) => classToken && classToken !== 'ui-button')
          .join(' ')
      return nativeElement(Tab, {
        ...native,
        key: index,
        value: index,
        'data-mui-component': 'Tab',
        label: nativeElement(
          Box,
          { component: 'span', className: 'ui-tab-label' },
          ...elements(item.childNodes),
        ),
      })
    }),
  )
}

function splitOptions(
  options: readonly NativeListOption[],
  selected: string,
  chooseOption: (value: string) => void,
): ReactNode[] {
  return uniqueKeys(
    options.map((option, index) =>
      nativeElement(
        MenuItem,
        {
          key: option.value || index,
          selected: option.value === selected,
          disabled: option.disabled,
          onClick: () => chooseOption(option.value),
        },
        option.label,
      ),
    ),
  )
}

function splitConfirmButton(
  props: ReactNodeProps,
  children: readonly ReactNode[],
): ReactElement {
  const className = ['ui-split-button__action', props.className]
    .filter(Boolean)
    .join(' ')

  return nativeElement(
    Button,
    { ...props, variant: 'contained', disableElevation: true, className },
    ...children,
  )
}

function splitTrigger(
  label: FieldAttributes[string],
  disabled: boolean,
  open: boolean,
  toggle: () => void,
): ReactElement {
  return nativeElement(
    Button,
    {
      type: 'button',
      variant: 'contained',
      disableElevation: true,
      className: 'ui-split-button__toggle',
      disabled,
      'aria-label': label,
      'aria-haspopup': 'menu',
      'aria-expanded': open ? 'true' : 'false',
      onClick: toggle,
    },
    '▾',
  )
}

export function NativeSplitButton({
  props,
  confirmNode,
  selectNode,
}: NativeSplitProps): ReactElement {
  const [open, setOpen] = useState(false),
    groupRef = useRef<HTMLDivElement>(null),
    selectRef = useRef<HTMLInputElement>(null),
    menuPress = useMenuPressAfterOpeningTouch()
  const options = selectNode
    ? [...selectNode.options].map((option) => ({
        value: option.value,
        label: option.textContent,
        disabled: option.disabled,
        selected: option.selected,
      }))
    : []
  const selected =
    options.find((option) => option.selected)?.value ?? options[0]?.value ?? ''
  const [value, setValue] = useState(selected)
  useLayoutEffect(() => setValue(selected), [selected])
  const confirmProps = confirmNode ? propsFor(confirmNode) : {}
  const confirmChildren = confirmNode ? elements(confirmNode.childNodes) : []
  const selectProps = selectNode ? propsFor(selectNode) : {}
  const menuLabel = props['data-menu-label'] || 'Choose option'

  function chooseOption(selection: string): void {
    setOpen(false)
    setValue(selection)
    const selector = requireNativeElement(selectRef.current)
    selector.value = selection
    selector.dispatchEvent(new Event('change', { bubbles: true }))
  }

  return nativeElement(
    React.Fragment,
    null,
    nativeElement(
      ButtonGroup,
      {
        ...props,
        ref: groupRef,
        variant: 'contained',
        disableElevation: true,
        className: ['ui-split-button', props.className]
          .filter(Boolean)
          .join(' '),
      },
      splitConfirmButton(confirmProps, confirmChildren),
      splitTrigger(menuLabel, options.length === 0, open, () =>
        setOpen((previous) => !previous),
      ),
    ),
    nativeElement('input', {
      ...selectProps,
      ref: selectRef,
      type: 'hidden',
      value,
      readOnly: true,
    }),
    nativeElement(
      Menu,
      {
        anchorEl: groupRef.current,
        open: open && Boolean(groupRef.current),
        onClose: () => setOpen(false),
        ...menuPress,
        anchorOrigin: { vertical: 'top', horizontal: 'right' },
        transformOrigin: { vertical: 'bottom', horizontal: 'right' },
      },
      splitOptions(options, value, chooseOption),
    ),
  )
}

export function NativeStepper({ props, items }: NativeListProps): ReactElement {
  const active = items.findIndex(
    (item) => item.getAttribute('aria-current') === 'step',
  )
  return nativeElement(
    Stepper,
    {
      ...props,
      component: 'nav',
      orientation: 'vertical',
      nonLinear: true,
      activeStep: active,
    },
    items.map((item, index) => {
      const button = item.querySelector('button')
      return nativeElement(
        Step,
        {
          key: index,
          completed: item.hasAttribute('data-built'),
          active: index === active,
        },
        button
          ? nativeElement(
              StepButton,
              { ...propsFor(button), 'data-mui-component': 'StepButton' },
              ...elements(button.childNodes),
            )
          : nativeElement(StepLabel, null, item.textContent),
      )
    }),
  )
}
