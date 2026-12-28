import { NativeAccordion } from './native-disclosure.mjs'
import React from 'react'
import Button from '@mui/material/Button'
import Box from '@mui/material/Box'
import InputBase from '@mui/material/InputBase'
import Link from '@mui/material/Link'
import IconButton from '@mui/material/IconButton'
import Toolbar from '@mui/material/Toolbar'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Paper from '@mui/material/Paper'
import { propsFor } from '../../utils/rendered-nodes.mts'
import { uniqueKeys } from '../../utils/rendered-nodes.mts'
import { widgetElement } from './native-widgets.mjs'
import { nativeElement } from './native-element.mjs'
import { render, disposeMaterialRoot } from './root-mount.mjs'
import {
  ChoiceField,
  NativeInput,
  NativeRange,
  NativeProgress,
} from './native-fields.mjs'
import { NativeButton } from './native-button.mjs'
import {
  NativeTabs,
  NativeSplitButton,
  NativeStepper,
} from './native-navigation.mjs'

import type { ReactElement, ReactNode } from 'react'
import type { ReactNodeProps } from '../../utils/rendered-nodes.types.mjs'
import type { NativeDomElement } from './runtime.types.mjs'

export const elements = (nodes: Iterable<Node>): ReactNode[] =>
  uniqueKeys([...nodes].map(element))

function headingVariant(tag: string): 'h1' | 'h2' | 'h3' {
  if (tag === 'H1') {
    return 'h1'
  }

  return tag === 'H2' ? 'h2' : 'h3'
}

function navigationElement(
  node: NativeDomElement,
  props: ReactNodeProps,
): ReactElement | undefined {
  if (node.hasAttribute('data-ui-tabs'))
    return nativeElement(NativeTabs, {
      key: props.key,
      props,
      items: [...node.children].filter((child) => child.tagName === 'BUTTON'),
    })
  if (node.hasAttribute('data-ui-split-button'))
    return nativeElement(NativeSplitButton, {
      key: props.key,
      props,
      confirmNode: node.querySelector<HTMLButtonElement>(':scope>button'),
      selectNode: node.querySelector<HTMLSelectElement>(':scope>select'),
    })
  if (node.hasAttribute('data-ui-stepper'))
    return nativeElement(NativeStepper, {
      key: props.key,
      props,
      items: [...node.children],
    })
  if (node.tagName === 'DETAILS') {
    const summary = node.querySelector<HTMLElement>(':scope>summary')
    return nativeElement(NativeAccordion, {
      key: props.key,
      props,
      summary,
      content: [...node.childNodes].filter((child) => child !== summary),
    })
  }
  const choice =
    node.tagName === 'LABEL' &&
    node.querySelector<HTMLInputElement>(
      ':scope>input[type=radio],:scope>input[type=checkbox]',
    )
  if (choice)
    return nativeElement(ChoiceField, {
      key: props.key,
      input: propsFor(choice),
      labelProps: props,
      label: elements([...node.childNodes].filter((child) => child !== choice)),
    })
}

function buttonElement(
  node: NativeDomElement,
  props: ReactNodeProps,
  children: readonly ReactNode[],
): ReactElement {
  const icon =
    /^[✕×✖−+☰▶■]$/u.test(node.textContent.trim()) &&
    !!node.getAttribute('aria-label')
  props['data-mui-component'] = icon ? 'IconButton' : 'Button'
  props.variant =
    node.classList.contains('primary') || node.dataset.uiVariant === 'filled'
      ? 'contained'
      : 'outlined'
  if (icon) delete props.variant
  const tooltip = node.matches('[data-exchange-slot]')
    ? props['aria-label'] || node.textContent.trim()
    : undefined
  return nativeElement(NativeButton, {
    key: props.key,
    component: icon ? IconButton : Button,
    props,
    children,
    tooltip,
  })
}

function layoutElement(
  node: NativeDomElement,
  props: ReactNodeProps,
  children: readonly ReactNode[],
): ReactElement | undefined {
  if (node.matches('.ui-form-stack'))
    return nativeElement(
      Stack,
      { ...props, component: node.localName, spacing: 2, useFlexGap: true },
      ...children,
    )
  if (node.tagName === 'HEADER')
    return nativeElement(
      Toolbar,
      { ...props, component: 'header', disableGutters: true, variant: 'dense' },
      ...children,
    )
  if (node.tagName === 'FOOTER')
    return nativeElement(
      Stack,
      {
        ...props,
        component: 'footer',
        direction: 'row',
        spacing: 1,
        useFlexGap: true,
      },
      ...children,
    )
  if (/^H[1-6]$/.test(node.tagName))
    return nativeElement(
      Typography,
      {
        ...props,
        component: node.localName,
        variant: headingVariant(node.tagName),
      },
      ...children,
    )
  if (node.tagName === 'P')
    return nativeElement(
      Typography,
      { ...props, component: 'p', variant: 'body2' },
      ...children,
    )
  if (node.tagName === 'ARTICLE')
    return nativeElement(
      Paper,
      { ...props, component: 'article', variant: 'outlined' },
      ...children,
    )
  if (node.tagName === 'A')
    return nativeElement(
      Link,
      { ...props, color: 'inherit', underline: 'hover' },
      ...children,
    )
}

function fieldElement(
  node: NativeDomElement,
  props: ReactNodeProps,
): ReactElement | undefined {
  if (
    node instanceof HTMLInputElement &&
    ['checkbox', 'radio'].includes(node.type)
  )
    return nativeElement(ChoiceField, {
      key: props.key,
      input: props,
      labelProps: { className: 'ui-standalone-choice' },
      label: [],
    })
  if (node.tagName === 'TEXTAREA')
    return nativeElement(InputBase, {
      ...props,
      component: 'span',
      multiline: true,
      defaultValue: node.textContent,
      className: 'ui-native-input-root',
      inputProps: { ...props, 'data-mui-field': 'text' },
    })
  if (node instanceof HTMLInputElement && node.type === 'range')
    return nativeElement(NativeRange, { key: props.key, input: props })
  if (
    node instanceof HTMLInputElement &&
    !['hidden', 'checkbox', 'radio', 'file', 'submit', 'button'].includes(
      node.type,
    )
  )
    return nativeElement(NativeInput, { key: props.key, input: props })
  if (node.tagName === 'PROGRESS')
    return nativeElement(NativeProgress, { key: props.key, input: props })
}

function containerElement(
  node: NativeDomElement,
  props: ReactNodeProps,
  children: readonly ReactNode[],
): ReactElement {
  if (node instanceof HTMLSelectElement) {
    const selected = [...node.options].find((option) => option.selected)
    if (selected) props.defaultValue = selected.value
  }
  if (node.tagName === 'OPTION') delete props.selected
  if (['IMG', 'INPUT', 'BR', 'HR', 'WBR', 'SOURCE'].includes(node.tagName))
    return nativeElement(Box, { ...props, component: node.localName })
  return nativeElement(
    Box,
    { ...props, component: node.localName },
    ...children,
  )
}

function element(node: Node, index: number): ReactNode {
  if (node.nodeType === 3) return node.textContent
  if (!(node instanceof HTMLElement || node instanceof SVGElement)) return null
  const props = propsFor(node)
  const nodeKey = String(
    props.id ||
      Object.entries(props)
        .find(([key]) => key.startsWith('data-') && !key.startsWith('data-ui-'))
        ?.join(':') ||
      index,
  )
  props.key = nodeKey
  const special = widgetElement(node, props) ?? navigationElement(node, props)
  if (special) {
    return special
  }

  const children = elements(node.childNodes)
  if (node.tagName === 'BUTTON') {
    return buttonElement(node, props, children)
  }

  const layout =
    layoutElement(node, props, children) ?? fieldElement(node, props)
  if (layout) {
    return layout
  }

  return containerElement(node, props, children)
}

export function renderMaterialNodes(
  root: Element,
  nodes: readonly Node[],
  { stable = false } = {},
): void {
  if (!stable) disposeMaterialRoot(root)
  render(root, nativeElement(React.Fragment, null, ...elements(nodes)))
}
