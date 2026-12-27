import type { TroopEquipmentOfferCopyProps } from '../../components/hero/TroopEquipmentOfferCopy/TroopEquipmentOfferCopy.types.js'
import type { OnlineLobbyNoticeProps } from '../../components/online/OnlineLobbyNotice/OnlineLobbyNotice.types.js'

export declare function showTroopEquipmentOffer(
  host: Element,
  icon: number,
  copy: TroopEquipmentOfferCopyProps,
): void

export declare function showOnlineLobbyNotice(
  host: Element,
  notice: OnlineLobbyNoticeProps,
): void

export declare function showHostedLibraryEmpty(
  host: Element,
  message: string,
): void

export declare function showHostedLibraryStructure(
  host: Element,
  title: string,
): void
