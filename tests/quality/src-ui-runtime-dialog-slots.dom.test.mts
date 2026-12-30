import { mountMaterialFixture } from './native-material-fixtures.mts'
import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { setupUser } from './mobile-user-fixtures.mts'
import {
  createMaterialDialogBoundary,
  disposeMaterialRoot,
} from '../../src/providers/material/runtime.mjs'
import type { ComponentType, ForwardedRef, ReactElement, Ref } from 'react'

interface DialogRootSlotProps {
  readonly ref?: Ref<HTMLDivElement> | undefined
}

interface DialogPaperProps {
  readonly className?: string | undefined
  readonly role?: string | undefined
  readonly tabIndex?: number | undefined
  readonly title?: string | undefined
  readonly 'data-active-paper'?: string | undefined
}

interface DialogSlotProps {
  readonly root: DialogRootSlotProps
  readonly paper: DialogPaperProps
}

interface DialogSlots {
  readonly container: ComponentType<{
    readonly style: { readonly opacity: string; readonly visibility: string }
  }>
  readonly paper: ComponentType<DialogPaperProps>
}

interface DialogWithoutFocusHandlerProps {
  readonly open: boolean
  readonly slots: DialogSlots
  readonly slotProps: DialogSlotProps
}

interface DeferredButtonProps {
  readonly 'data-test-button-slot'?: string | undefined
}

interface ButtonModule {
  readonly default: ComponentType<
    DeferredButtonProps & {
      readonly ref?: ForwardedRef<HTMLButtonElement> | undefined
    }
  >
}

vi.mock('@mui/material/Dialog', async () => {
  const { createElement } = await import('react')

  function DialogWithoutFocusHandler({
    open,
    slots,
    slotProps,
  }: DialogWithoutFocusHandlerProps): ReactElement | null {
    if (!open) return null

    return createElement(
      'div',
      { ref: slotProps.root.ref },
      createElement(
        slots.container,
        { style: { opacity: '1', visibility: 'visible' } },
        createElement(slots.paper, {
          ...slotProps.paper,
          className: 'MuiDialog-paper',
          role: 'dialog',
          tabIndex: -1,
          title: 'The wrapper title',
          'data-active-paper': 'yes',
        }),
      ),
    )
  }

  return { default: DialogWithoutFocusHandler }
})

vi.mock('@mui/material/Button', async (importOriginal) => {
  const { createElement, forwardRef } = await import('react')
  const actual = await importOriginal<ButtonModule>()
  const DeferredButton = forwardRef<HTMLButtonElement, DeferredButtonProps>(
    function DeferredButton(
      props: DeferredButtonProps,
      ref: ForwardedRef<HTMLButtonElement>,
    ): ReactElement | null {
      if (props['data-test-button-slot'] === 'pending') return null

      return createElement(actual.default, { ...props, ref })
    },
  )

  return { ...actual, default: DeferredButton }
})

let boundary: ReturnType<typeof createMaterialDialogBoundary> | undefined

afterEach(() => {
  boundary?.dispose()

  for (const host of document.body.children) disposeMaterialRoot(host)

  document.body.replaceChildren()
})

it('adopts an unfocused paper slot and forwards only attributes owned by the dialog', async () => {
  const native = document.createElement('section')

  native.title = 'Native title'
  native.style.opacity = '0.5'

  const field = document.createElement('input')

  native.append(field)
  document.body.append(native)

  const fieldChange = vi.fn()

  field.addEventListener('change', fieldChange)
  boundary = createMaterialDialogBoundary(native, { ariaLabel: 'Army' })
  boundary.setOpen(true)

  expect(native.closest('.MuiDialog-paper')).toBe(native)
  expect(native.getAttribute('role')).toBe('dialog')
  expect(native.getAttribute('aria-label')).toBe('Army')
  expect(native.dataset.activePaper).toBe('yes')
  expect(native.title).toBe('Native title')
  expect(native.style.opacity).toBe('1')

  field.focus()

  expect(document.activeElement).toBe(field)

  const player = setupUser()

  await player.keyboard('12')
  await player.tab()

  expect(field.value).toBe('12')
  expect(fieldChange).toHaveBeenCalledOnce()

  boundary.setOpen(false)

  expect(native.parentElement).toBe(document.body)
  expect(native.getAttribute('role')).toBeNull()
  expect(native.getAttribute('aria-label')).toBeNull()
  expect(native.dataset.activePaper).toBeUndefined()
  expect(native.title).toBe('Native title')
  expect(native.style.opacity).toBe('0.5')
})

it('restores the disabled state once a deferred button slot mounts', () => {
  const host = document.createElement('main')

  document.body.append(host)
  mountMaterialFixture(
    host,
    '<button disabled data-test-button-slot="pending">Apply</button>',
  )

  expect(screen.queryByRole('button', { name: 'Apply' })).toBeNull()

  mountMaterialFixture(
    host,
    '<button data-test-button-slot="ready">Apply</button>',
    {
      stable: true,
    },
  )

  const button = screen.queryByRole('button', { name: 'Apply' })

  if (!(button instanceof HTMLButtonElement)) {
    throw new Error('Missing button')
  }

  expect(button.disabled).toBe(false)

  mountMaterialFixture(
    host,
    '<button disabled data-test-button-slot="ready">Apply</button>',
    { stable: true },
  )

  expect(screen.queryByRole('button', { name: 'Apply' })).toBe(button)
  expect(button.disabled).toBe(true)
  expect(button.classList.contains('Mui-disabled')).toBe(true)
})
