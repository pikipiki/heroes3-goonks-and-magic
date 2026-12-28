import type { GameComponentRegistry } from './game-component-registry.types.mjs'

const GAME_COMPONENT_REGISTRY: GameComponentRegistry = {
  calendar: [
    'KingdomChrome',
    'src/components/game/KingdomChrome/KingdomChrome.tsx',
  ],
  search: [
    'SearchFilterBar',
    'src/components/game/SearchFilterBar/SearchFilterBar.tsx',
  ],
  scenario: [
    'ScenarioCard',
    'src/components/game/ScenarioCard/ScenarioCard.tsx',
  ],
  players: ['PlayerSetup', 'src/components/game/PlayerSetup/PlayerSetup.tsx'],
  hero: [
    'HeroIdentityCard',
    'src/components/game/HeroIdentityCard/HeroIdentityCard.tsx',
  ],
  army: ['ArmyGrid', 'src/components/game/ArmyGrid/ArmyGrid.tsx'],
  inventory: [
    'InventoryGrid',
    'src/components/game/InventoryGrid/InventoryGrid.tsx',
  ],
  transfer: [
    'TransferPanel',
    'src/components/game/TransferPanel/TransferPanel.tsx',
  ],
  details: [
    'CreatureDetails',
    'src/components/game/CreatureDetails/CreatureDetails.tsx',
  ],
  'evolution-grid': [
    'EvolutionPicker',
    'src/components/game/EvolutionPicker/EvolutionPicker.tsx',
  ],
  roster: [
    'RecruitmentRoster',
    'src/components/game/RecruitmentRoster/RecruitmentRoster.tsx',
  ],
  building: [
    'BuildingProject',
    'src/components/game/BuildingProject/BuildingProject.tsx',
  ],
  hire: ['HeroHireCard', 'src/components/game/HeroHireCard/HeroHireCard.tsx'],
  spells: ['SpellPicker', 'src/components/game/SpellPicker/SpellPicker.tsx'],
  skills: ['SkillTree', 'src/components/game/SkillTree/SkillTree.tsx'],
  upgrade: [
    'UpgradeQuote',
    'src/components/game/UpgradeQuote/UpgradeQuote.tsx',
  ],
  trade: [
    'MarketTradePanel',
    'src/components/game/MarketTradePanel/MarketTradePanel.tsx',
  ],
  ranking: [
    'KingdomRanking',
    'src/components/game/KingdomRanking/KingdomRanking.tsx',
  ],
  'battle-hud': ['BattleHUD', 'src/components/game/BattleHUD/BattleHUD.tsx'],
  result: ['BattleResult', 'src/components/game/BattleResult/BattleResult.tsx'],
  save: [
    'SaveRecoveryPanel',
    'src/components/game/SaveRecoveryPanel/SaveRecoveryPanel.tsx',
  ],
  storage: [
    'StorageUsage',
    'src/components/game/StorageUsage/StorageUsage.tsx',
  ],
  rules: [
    'RuleOptionRow',
    'src/components/game/RuleOptionRow/RuleOptionRow.tsx',
  ],
  copy: [
    'CopyCodeField',
    'src/components/game/CopyCodeField/CopyCodeField.tsx',
  ],
  dynamic: [
    'NativeDialogForm',
    'src/components/game/NativeDialogForm/NativeDialogForm.tsx',
  ],
  media: ['MediaViewer', 'src/components/game/MediaViewer/MediaViewer.tsx'],
  consequences: [
    'ConsequenceSummary',
    'src/components/game/ConsequenceSummary/ConsequenceSummary.tsx',
  ],
}

export { GAME_COMPONENT_REGISTRY as gameComponentRegistry }
