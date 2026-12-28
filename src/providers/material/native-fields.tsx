import { createElement } from 'react'
import { useState } from 'react'
import { useRef } from 'react'
import { useCallback } from 'react'
import { flushSync } from 'react-dom'
import {
  Box as MuiBox,
  InputBase,
  Slider,
  LinearProgress,
  Radio,
  Checkbox,
  FormControlLabel,
} from '../../components/material/components.mjs'
import { nativeElement } from './native-element.mjs'
import { render } from './root-mount.mjs'

import type { ReactElement } from 'react'
import type { ChangeEvent } from 'react'
import type { FieldOptions } from '../../browser/ui/material-components.types.mjs'
import type { ChoiceFieldProps } from './runtime.types.mjs'
import type { NativeFieldProps } from './runtime.types.mjs'
import type {
  RangeSteps,
  FieldAttributes,
  NativeRangeValue,
} from './runtime.types.mjs'

const INITIAL_RANGE_VALUE = 50
const DEFAULT_RANGE_MAX = 100
const PERCENT_SCALE = 100

const fields = new WeakMap<Element, () => void>()

export function syncMaterialFields(root: Element): void {
  for (const node of root.querySelectorAll('input[data-mui-field]')) {
    fields.get(node)?.()
  }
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
  const elementRef = useCallback((node: HTMLInputElement | null) => {
    if (node) {
      fields.set(node, () => {
        setChecked(node.checked)
        setDisabled(node.disabled)
      })
      node.addEventListener('change', (event) => {
        if (event.isTrusted) {
          event.stopImmediatePropagation()
        }
      })
    }
  }, [])
  const { defaultChecked, checked: ignored, type, ...native } = input

  function updateChoice(event: ChangeEvent<HTMLInputElement>): void {
    const node = event.target,
      value = node.checked
    flushSync(() => setChecked(value))
    node.checked = value
    node.dispatchEvent(new Event('change', { bubbles: true }))
    syncMaterialFields(document.body)
  }

  const control = nativeElement(type === 'radio' ? Radio : Checkbox, {
    checked,
    disabled,
    name: input.name,
    value: input.value,
    slotProps: {
      input: { ...native, ref: elementRef, 'data-mui-field': 'choice' },
    },
    onChange: updateChoice,
  })
  if (standalone) {
    return control
  }

  return nativeElement(FormControlLabel, {
    ...labelProps,
    control,
    label: nativeElement(MuiBox, { component: 'span' }, ...label),
  })
}

export function NativeInput({ input }: NativeFieldProps): ReactElement {
  const [disabled, setDisabled] = useState(Boolean(input.disabled))
  const elementRef = useCallback((node: HTMLInputElement | null) => {
    if (node) {
      fields.set(node, () => setDisabled(node.disabled))
    }
  }, [])
  const { style, className, defaultValue, ...attrs } = input

  return nativeElement(InputBase, {
    className: 'ui-native-input-root',
    disabled,
    defaultValue,
    disableInjectingGlobalStyles: true,
    inputProps: {
      ...attrs,
      style,
      className,
      ref: elementRef,
      'data-mui-field': 'text',
    },
  })
}

function rangeMarks(
  markStyle: FieldAttributes[string],
  range: RangeSteps,
): boolean | { value: number; label: string }[] {
  const { min: minimum, max: maximum, step } = range
  if (markStyle !== 'labels' || !step) {
    return markStyle !== undefined
  }

  return Array.from(
    { length: Math.floor((maximum - minimum) / step) + 1 },
    (_entry, index) => {
      const value = minimum + index * step
      const label = String(value)

      return { value, label }
    },
  )
}

function readRangeValue(node: HTMLInputElement): NativeRangeValue {
  const value = Number(node.value)
  const minimum = Number(node.min || 0)
  const maximum = Number(node.max || DEFAULT_RANGE_MAX)
  const step = node.step === 'any' ? null : Number(node.step || 1)

  return { value, min: minimum, max: maximum, step, disabled: node.disabled }
}

function sameRangeValue(
  previous: NativeRangeValue,
  next: NativeRangeValue,
): boolean {
  const measures = Object.entries(next)

  return measures.every(
    ([entryKey, value]) => Reflect.get(previous, entryKey) === value,
  )
}

function progressPercent(
  amount: number,
  maximum: FieldAttributes['max'],
): number {
  return Math.max(
    0,
    Math.min(PERCENT_SCALE, (amount / Number(maximum || 1)) * PERCENT_SCALE),
  )
}

export function NativeRange({ input }: NativeFieldProps): ReactElement {
  const initial = {
    value: Number(input.defaultValue ?? INITIAL_RANGE_VALUE),
    min: Number(input.min ?? 0),
    max: Number(input.max ?? DEFAULT_RANGE_MAX),
    step: input.step === 'any' ? null : Number(input.step ?? 1),
    disabled: Boolean(input.disabled),
  }
  const [value, setValue] = useState(initial),
    nativeRef = useRef<HTMLInputElement>(null)
  const elementRef = useCallback((node: HTMLInputElement | null) => {
    nativeRef.current = node
    if (!node) {
      return
    }

    const rangeInput = node

    function updateFromField(): void {
      const next = readRangeValue(rangeInput)
      setValue((previous) => (sameRangeValue(previous, next) ? previous : next))
    }

    fields.set(node, updateFromField)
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

  function update(_event: Event, next: number): void {
    setValue((previous) => ({ ...previous, value: next }))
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
        ref: elementRef,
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
  const elementRef = useCallback(
    (node: HTMLInputElement | null) => {
      if (node) {
        function readProgress(): number | null {
          return value
        }

        function updateProgress(next: unknown): void {
          setValue(Number(next))
        }

        Object.defineProperty(node, 'value', {
          configurable: true,
          get: readProgress,
          set: updateProgress,
        })
      }
    },
    [value],
  )

  const {
    value: ignored,
    max: maximum,
    'data-buffer': buffer,
    ...props
  } = input

  const determinate = buffer === undefined ? 'determinate' : 'buffer'
  const variant = value === null ? 'indeterminate' : determinate

  const bufferUnavailable = value === null || buffer === undefined

  return nativeElement(LinearProgress, {
    ...props,
    ref: elementRef,
    variant,
    value: value === null ? undefined : progressPercent(value, maximum),
    valueBuffer: bufferUnavailable
      ? undefined
      : progressPercent(Number(buffer), maximum),
  })
}

export function createMaterialField(input: FieldOptions = {}): {
  element: HTMLSpanElement
  input: HTMLInputElement | null
} {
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

  const nativeInput = host.querySelector('input')

  return { element: host, input: nativeInput }
}
