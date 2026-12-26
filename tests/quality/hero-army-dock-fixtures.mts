import type {
  HeroArmyDockLabels,
  HeroArmyDockState,
} from '../../src/components/hero/HeroArmyDock/HeroArmyDock.types'

export const ARMY_DOCK_LABELS: HeroArmyDockLabels = {
  equipment: 'Objets de troupe',
  equipmentTitle: 'Équiper une troupe avec un objet du sac',
  manage: 'Gérer la troupe',
  details: '🔍 Fiche',
  detailsTitle: 'Voir la fiche détaillée de la créature',
  more: 'Plus',
  moreAccessible: 'Plus d’actions',
  split: 'Scinder',
  quantity: 'Quantité à scinder',
  decrease: 'Diminuer la quantité',
  increase: 'Augmenter la quantité',
}

export const AVAILABLE_ARMY_DOCK: HeroArmyDockState = {
  visible: true,
  showEquipment: true,
  showManage: true,
  canManage: true,
  canInspect: true,
  canSplit: true,
  split: null,
  labels: ARMY_DOCK_LABELS,
}
