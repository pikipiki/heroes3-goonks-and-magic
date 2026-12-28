import React from 'react'
import { useState } from 'react'
import { useRef } from 'react'
import { useCallback } from 'react'
import { useLayoutEffect } from 'react'
import { flushSync } from 'react-dom'
import {
  Button,
  ButtonGroup,
  Box as MuiBox,
  MenuItem,
  Menu,
  Tabs,
  useMediaQuery,
  Tab as MuiTab,
  Stepper,
  Step,
  StepButton,
  StepLabel,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  SvgIcon,
} from '../../components/material/components.mjs'
import { useMenuPressAfterOpeningTouch } from '../../components/material/SplitButton/SplitButton.js'
import { propsFor } from '../../utils/rendered-nodes.mts'
import { uniqueKeys } from '../../utils/rendered-nodes.mts'
import { nativeElement, requireNativeElement } from './native-element.mjs'
import { elements } from './native-nodes.mjs'

import type { ReactNodeProps } from '../../utils/rendered-nodes.types.mjs'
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
    items.findIndex((entry) => entry.getAttribute('aria-pressed') === 'true'),
  )
  const [value, setValue] = useState(selected)
  useLayoutEffect(() => setValue(selected), [selected])
  const tabProps = {
    ...props,
    className: [props.className, vertical ? 'ui-vertical-tabs' : '']
      .filter((className) => className !== '' && className != null)
      .join(' '),
  }

  function changeActiveTab(_event: SyntheticEvent, next: number): void {
    setValue(next)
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
      onChange: changeActiveTab,
    },
    items.map((entry, index) => {
      const native = propsFor(entry)
      if (typeof native.className === 'string') {
        native.className = native.className
          .split(/\s+/)
          .filter((classToken) => classToken && classToken !== 'ui-button')
          .join(' ')
      }

      return nativeElement(MuiTab, {
        ...native,
        key: index,
        value: index,
        'data-mui-component': 'Tab',
        label: nativeElement(
          MuiBox,
          { component: 'span', className: 'ui-tab-label' },
          ...elements(entry.childNodes),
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
    options.map((option, index) => {
      function activateOption(): void {
        chooseOption(option.value)
      }

      return nativeElement(
        MenuItem,
        {
          key: option.value || index,
          selected: option.value === selected,
          disabled: option.disabled,
          onClick: activateOption,
        },
        option.label,
      )
    }),
  )
}

function splitConfirmButton(
  props: ReactNodeProps,
  children: readonly ReactNode[],
): ReactElement {
  const className = ['ui-split-button__action', props.className]
    .filter((className) => className !== '' && className != null)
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

  function closeOptions(): void {
    setOpen(false)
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
          .filter((className) => className !== '' && className != null)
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
        onClose: closeOptions,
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
    (entry) => entry.getAttribute('aria-current') === 'step',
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
    items.map((entry, index) => {
      const button = entry.querySelector('button')

      return nativeElement(
        Step,
        {
          key: index,
          completed: entry.hasAttribute('data-built'),
          active: index === active,
        },
        button
          ? nativeElement(
              StepButton,
              { ...propsFor(button), 'data-mui-component': 'StepButton' },
              ...elements(button.childNodes),
            )
          : nativeElement(StepLabel, null, entry.textContent),
      )
    }),
  )
}
