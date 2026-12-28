import { createElement } from 'react'
import { useState } from 'react'
import { useRef } from 'react'
import { useCallback } from 'react'
import { flushSync } from 'react-dom'
import Box from '@mui/material/Box'
import InputBase from '@mui/material/InputBase'
import Slider from '@mui/material/Slider'
import LinearProgress from '@mui/material/LinearProgress'
import Radio from '@mui/material/Radio'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import { nativeElement } from './native-element.mjs'
import { render } from './root-mount.mjs'

import type { ReactElement } from 'react'
import type { ChangeEvent } from 'react'
import type { FieldOptions } from '../../browser/ui/material-components.types.mjs'
import type { ChoiceFieldProps } from './runtime.types.mjs'
import type { NativeFieldProps } from './runtime.types.mjs'
import type { RangeSteps, FieldAttributes } from './runtime.types.mjs'

const fields = new WeakMap<Element, () => void>()

export function syncMaterialFields(root: Element): void {
  for (const node of root.querySelectorAll('input[data-mui-field]'))
    fields.get(node)?.()
}

export function ChoiceField({
  input,
  label = [],
  labelProps,
  standalone = false,
}: ChoiceFieldProps): ReactElement {
  const [checked, setChecked] = useState(
      Boolean(input.checked ?? input.defaultChecked),
    ),
    [disabled, setDisabled] = useState(Boolean(input.disabled))
  const ref = useCallback((node: HTMLInputElement | null) => {
    if (node) {
      fields.set(node, () => {
        setChecked(node.checked)
        setDisabled(node.disabled)
      })
      node.addEventListener('change', (event) => {
        if (event.isTrusted) event.stopImmediatePropagation()
      })
    }
  }, [])
  const { defaultChecked, checked: ignored, type, ...native } = input
  const control = nativeElement(type === 'radio' ? Radio : Checkbox, {
    checked,
    disabled,
    name: input.name,
    value: input.value,
    slotProps: { input: { ...native, ref, 'data-mui-field': 'choice' } },
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const node = event.target,
        value = node.checked
      flushSync(() => setChecked(value))
      node.checked = value
      node.dispatchEvent(new Event('change', { bubbles: true }))
      syncMaterialFields(document.body)
    },
  })
  if (standalone) return control
  return nativeElement(FormControlLabel, {
    ...labelProps,
    control,
    label: nativeElement(Box, { component: 'span' }, ...label),
  })
}

export function NativeInput({ input }: NativeFieldProps): ReactElement {
  const [disabled, setDisabled] = useState(Boolean(input.disabled))
  const ref = useCallback((node: HTMLInputElement | null) => {
    if (node) fields.set(node, () => setDisabled(node.disabled))
  }, [])
  const { style, className, defaultValue, ...attrs } = input
  return nativeElement(InputBase, {
    className: 'ui-native-input-root',
    disabled,
    defaultValue,
    disableInjectingGlobalStyles: true,
    inputProps: { ...attrs, style, className, ref, 'data-mui-field': 'text' },
  })
}

function rangeMarks(
  markStyle: FieldAttributes[string],
  range: RangeSteps,
): boolean | { value: number; label: string }[] {
  const { min, max, step } = range
  if (markStyle !== 'labels' || !step) {
    return markStyle !== undefined
  }

  return Array.from(
    { length: Math.floor((max - min) / step) + 1 },
    (_entry, index) => {
      const value = min + index * step
      const label = String(value)

      return { value, label }
    },
  )
}

export function NativeRange({ input }: NativeFieldProps): ReactElement {
  const initial = {
    value: Number(input.defaultValue ?? 50),
    min: Number(input.min ?? 0),
    max: Number(input.max ?? 100),
    step: input.step === 'any' ? null : Number(input.step ?? 1),
    disabled: Boolean(input.disabled),
  }
  const [value, setValue] = useState(initial),
    nativeRef = useRef<HTMLInputElement>(null)
  const ref = useCallback((node: HTMLInputElement | null) => {
    nativeRef.current = node
    if (!node) return
    fields.set(node, () => {
      const next = {
        value: Number(node.value),
        min: Number(node.min || 0),
        max: Number(node.max || 100),
        step: node.step === 'any' ? null : Number(node.step || 1),
        disabled: node.disabled,
      }
      setValue((old) =>
        Object.entries(next).every(
          ([key, value]) => Reflect.get(old, key) === value,
        )
          ? old
          : next,
      )
    })
  }, [])
  const {
    defaultValue,
    type,
    style,
    className,
    'data-marks': markStyle,
    ...attrs
  } = input
  const marks = rangeMarks(markStyle, value)
  const update = (_event: Event, next: number): void => {
    setValue((old) => ({ ...old, value: next }))
    const node = nativeRef.current
    if (node) {
      node.value = String(next)
      node.dispatchEvent(new Event('input', { bubbles: true }))
      node.dispatchEvent(new Event('change', { bubbles: true }))
    }
  }
  const empty = !(value.max > value.min),
    visual = {
      ...value,
      value: empty
        ? value.min
        : Math.max(value.min, Math.min(value.max, value.value)),
      max: empty ? value.min + 1 : value.max,
      disabled: value.disabled || empty,
    }
  return nativeElement(Slider, {
    ...visual,
    marks,
    className: 'ui-native-slider ' + (className || ''),
    style,
    'aria-label': input['aria-label'] || input.title,
    slotProps: {
      input: {
        ...attrs,
        min: value.min,
        max: value.max,
        ref,
        'data-mui-field': 'range',
        'aria-valuemax': value.max,
      },
    },
    onChange: update,
  })
}

export function NativeProgress({ input }: NativeFieldProps): ReactElement {
  const [value, setValue] = useState(
    input.value === undefined ? null : Number(input.value),
  )
  const ref = useCallback(
    (node: HTMLInputElement | null) => {
      if (node)
        Object.defineProperty(node, 'value', {
          configurable: true,
          get: () => value,
          set: (next) => setValue(Number(next)),
        })
    },
    [value],
  )
  const { value: ignored, max, 'data-buffer': buffer, ...props } = input,
    percent = (amount: number): number =>
      Math.max(0, Math.min(100, (amount / Number(max || 1)) * 100))
  const determinate = buffer === undefined ? 'determinate' : 'buffer'
  const variant = value === null ? 'indeterminate' : determinate

  return nativeElement(LinearProgress, {
    ...props,
    ref,
    variant,
    value: value === null ? undefined : percent(value),
    valueBuffer:
      value === null || buffer === undefined
        ? undefined
        : percent(Number(buffer)),
  })
}

export function createMaterialField(input: FieldOptions = {}) {
  const host = document.createElement('span')
  host.className = 'ui-native-field-host'
  host.style.display = 'contents'
  const props: FieldAttributes = { ...input }
  if ('value' in props) {
    props.defaultValue = props.value
    delete props.value
  }
  render(
    host,
    ['radio', 'checkbox'].includes(String(props.type))
      ? nativeElement(ChoiceField, { input: props, standalone: true })
      : nativeElement(NativeInput, { input: props }),
  )
  return { element: host, input: host.querySelector('input') }
}
