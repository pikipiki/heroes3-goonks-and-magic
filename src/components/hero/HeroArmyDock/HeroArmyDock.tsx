import { useState } from 'react'
import { useSource } from '../../../hooks/useSource'
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  InputBase,
} from '../../../ui/components.mjs'
import { HeroArmyDockMenu } from './HeroArmyDockMenu'
import type { ChangeEvent, MouseEvent, ReactNode } from 'react'
import type {
  HeroArmyDockProps,
  HeroArmyDockSourceProps,
  HeroArmyQuantityDraft,
  HeroArmySplitEditorProps,
} from './HeroArmyDock.types'

const SPLIT_TOGGLE_INPUT = {
  id: 'hero-army-split',
  'data-mui-field': 'choice',
}
const SPLIT_QUANTITY_ID = 'hero-army-split-num'
const MINIMUM_SPLIT_QUANTITY = 1
const DECREASE_SPLIT_QUANTITY = -1
const INCREASE_SPLIT_QUANTITY = 1
const DECREASE_MARK = '−'
const INCREASE_MARK = '+'

function HeroArmySplitEditor({
  split,
  labels,
  onTypeSplit,
  onStepSplit,
}: HeroArmySplitEditorProps): ReactNode {
  const [draft, setDraft] = useState<HeroArmyQuantityDraft | null>(null)
  const canonical = String(split.amount)
  const shown = draft?.revision === split.revision ? draft.value : canonical
  const quantityInput = {
    'aria-label': labels.quantity,
    'data-mui-field': 'text',
    min: MINIMUM_SPLIT_QUANTITY,
    max: split.maximum,
  }

  function typeQuantity(
    event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ): void {
    const { value } = event.target
    setDraft({ value, revision: split.revision })
    onTypeSplit(value)
  }

  function decreaseQuantity(): void {
    setDraft(null)
    onStepSplit(DECREASE_SPLIT_QUANTITY)
  }

  function increaseQuantity(): void {
    setDraft(null)
    onStepSplit(INCREASE_SPLIT_QUANTITY)
  }

  return (
    <Box className="hero-army-split-amount">
      <IconButton
        type="button"
        data-mui-component="IconButton"
        aria-label={labels.decrease}
        data-hero-split-delta={DECREASE_SPLIT_QUANTITY}
        onClick={decreaseQuantity}
      >
        {DECREASE_MARK}
      </IconButton>
      <InputBase
        type="number"
        className="ui-native-input-root"
        disableInjectingGlobalStyles
        id={SPLIT_QUANTITY_ID}
        value={shown}
        slotProps={{ input: quantityInput }}
        onChange={typeQuantity}
      />
      <IconButton
        type="button"
        data-mui-component="IconButton"
        aria-label={labels.increase}
        data-hero-split-delta={INCREASE_SPLIT_QUANTITY}
        onClick={increaseQuantity}
      >
        {INCREASE_MARK}
      </IconButton>
    </Box>
  )
}

function DirectArmyActions({ state, actions }: HeroArmyDockProps): ReactNode {
  const { showEquipment, showManage, labels, canManage } = state

  function equipTroop(event: MouseEvent<HTMLButtonElement>): void {
    actions.onEquipment(event.currentTarget)
  }

  return (
    <>
      {showEquipment && (
        <Button
          type="button"
          variant="outlined"
          className="ui-button"
          data-mui-component="Button"
          data-ui-variant="tonal"
          data-hero-troop-equipment
          title={labels.equipmentTitle}
          onClick={equipTroop}
        >
          {labels.equipment}
        </Button>
      )}
      {showManage && (
        <Button
          type="button"
          variant="outlined"
          className="ui-button"
          data-mui-component="Button"
          data-ui-variant="tonal"
          data-hero-manage-troops
          disabled={!canManage}
          onClick={actions.onManage}
        >
          {labels.manage}
        </Button>
      )}
    </>
  )
}

export function HeroArmyDock({ state, actions }: HeroArmyDockProps): ReactNode {
  if (!state.visible) {
    return null
  }

  const { labels, canSplit, canInspect, split } = state

  function syncDetailsDisabled(control: HTMLButtonElement | null): void {
    if (control) {
      control.disabled = !canInspect
    }
  }
  const needsMenu = state.showEquipment && state.showManage

  function toggleSplit(event: ChangeEvent<HTMLInputElement>): void {
    actions.onToggleSplit(event.target.checked)
  }

  return (
    <>
      {!needsMenu && <DirectArmyActions state={state} actions={actions} />}
      <FormControlLabel
        className="hero-army-split-toggle"
        control={
          <Checkbox
            checked={split !== null}
            disabled={!canSplit}
            onChange={toggleSplit}
            slotProps={{ input: SPLIT_TOGGLE_INPUT }}
          />
        }
        label={labels.split}
      />
      {split !== null && (
        <HeroArmySplitEditor
          split={split}
          labels={labels}
          onTypeSplit={actions.onTypeSplit}
          onStepSplit={actions.onStepSplit}
        />
      )}
      <Box className="ui-action-group hero-army-dock__details">
        <Button
          type="button"
          variant="outlined"
          className="hero-army-details-btn"
          data-mui-component="Button"
          data-hero-army-details
          title={labels.detailsTitle}
          ref={syncDetailsDisabled}
          onClick={actions.onInspect}
        >
          {labels.details}
        </Button>
      </Box>
      {needsMenu && <HeroArmyDockMenu state={state} actions={actions} />}
    </>
  )
}

export function HeroArmyDockFromSource({
  state,
  actions,
}: HeroArmyDockSourceProps): ReactNode {
  const snapshot = useSource(state)

  return <HeroArmyDock state={snapshot} actions={actions} />
}
