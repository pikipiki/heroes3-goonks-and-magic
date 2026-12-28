import React, {
  createElement,
  forwardRef,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import Select from '@mui/material/Select'
import { selectMenuGeometry } from '../../../browser/ui/adaptive-select-geometry.mjs'
import type {
  ForwardedTrigger,
  MenuPaperSlot,
  PaperStyle,
  PaperSlotOwner,
  UpwardSelectMenuProps,
  UpwardSelectProps,
} from './UpwardSelect.types.mjs'
import type { SyntheticEvent } from 'react'

const PAPER_MARGIN = 4
const MENU_MARGIN = 8

function applyRef(
  forwarded: ForwardedTrigger,
  triggerNode: HTMLElement | null,
): void {
  if (typeof forwarded === 'function') {
    forwarded(triggerNode)
  } else if (forwarded !== null) {
    forwarded.current = triggerNode
  }
}

function withDirectionConstraint(
  value: PaperStyle | undefined,
  opensDown: boolean,
  available: number,
): PaperStyle {
  const direction = opensDown ? 'down' : 'up'
  const marginTop = opensDown ? PAPER_MARGIN : -PAPER_MARGIN
  const style = { ...value?.style, maxHeight: available, marginTop }

  return { ...value, 'data-ui-select-direction': direction, style }
}

function resolvePaperSlot(
  paper: MenuPaperSlot | undefined,
  opensDown: boolean,
  available: number,
): MenuPaperSlot {
  if (typeof paper === 'function') {
    return (state: PaperSlotOwner) =>
      withDirectionConstraint(paper(state), opensDown, available)
  }

  return withDirectionConstraint(paper, opensDown, available)
}

const UpwardSelect = forwardRef<HTMLElement, UpwardSelectProps>(
  function UpwardSelect(
    {
      menuDirection = 'auto',
      MenuProps = {},
      onOpen,
      onClose,
      open: controlledOpen,
      ...props
    }: UpwardSelectProps,
    forwarded: ForwardedTrigger,
  ): React.ReactElement {
    const [opensDown, setDown] = useState(menuDirection !== 'up')
    const trigger = useRef<HTMLElement>(null)
    const [localOpen, setLocalOpen] = useState(false)
    const [available, setAvailable] = useState(1)
    const open = controlledOpen ?? localOpen

    const measure = useCallback(() => {
      const bounds = trigger.current?.getBoundingClientRect()
      const geometry = selectMenuGeometry({
        measuredTop: bounds?.top,
        measuredBottom: bounds?.bottom,
        viewportHeight: window.innerHeight,
        optionCount: React.Children.count(props.children),
        direction: menuDirection,
      })
      setDown(geometry.opensDown)
      setAvailable(geometry.availableHeight)
    }, [menuDirection, props.children])

    const setRef = useCallback(
      (triggerNode: HTMLElement | null) => {
        trigger.current = triggerNode
        applyRef(forwarded, triggerNode)
      },
      [forwarded],
    )

    useLayoutEffect(() => {
      if (!open) {
        return
      }

      measure()
      window.addEventListener('resize', measure)

      return () => window.removeEventListener('resize', measure)
    }, [open, measure])

    const paper = MenuProps.slotProps?.paper
    const paperSlot = resolvePaperSlot(paper, opensDown, available)

    function handleOpen(event: SyntheticEvent): void {
      measure()
      setLocalOpen(true)
      onOpen?.(event)
    }

    function handleClose(event: SyntheticEvent): void {
      setLocalOpen(false)
      onClose?.(event)
    }

    const menuProps: UpwardSelectMenuProps = {
      ...MenuProps,
      transitionDuration: 0,
      variant: 'menu',
      marginThreshold: MENU_MARGIN,
      anchorOrigin: {
        vertical: opensDown ? 'bottom' : 'top',
        horizontal: 'left',
      },
      transformOrigin: {
        vertical: opensDown ? 'top' : 'bottom',
        horizontal: 'left',
      },
      slotProps: { ...MenuProps.slotProps, paper: paperSlot },
    }

    return createElement(Select<string>, {
      ...props,
      ref: setRef,
      open,
      onOpen: handleOpen,
      onClose: handleClose,
      MenuProps: menuProps,
    })
  },
)

export default UpwardSelect
