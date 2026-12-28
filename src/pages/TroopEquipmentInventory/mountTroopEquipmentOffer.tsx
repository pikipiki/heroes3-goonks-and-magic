import { TroopEquipmentOfferCopy } from '../../components/hero/TroopEquipmentOfferCopy/TroopEquipmentOfferCopy'
import { Box } from '../../components/material/components.mjs'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type { TroopEquipmentOfferCopyProps } from '../../components/hero/TroopEquipmentOfferCopy/TroopEquipmentOfferCopy.types'

const OFFER_ICON_SIZE = 64

export function showTroopEquipmentOffer(
  host: Element,
  icon: number,
  copy: TroopEquipmentOfferCopyProps,
): void {
  renderScreen(
    host,
    <>
      <Box
        component="canvas"
        width={OFFER_ICON_SIZE}
        height={OFFER_ICON_SIZE}
        data-progression-icon={icon}
        aria-hidden="true"
      />
      <TroopEquipmentOfferCopy {...copy} />
    </>,
  )
}
