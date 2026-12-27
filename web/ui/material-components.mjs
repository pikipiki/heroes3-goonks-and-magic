// MUI-backed rendering extends the stable native UI contract. Keep the
// original facade intact for WoG adapters with recorded source contracts.
export * from './components.mjs';
export {useKingdomChrome} from './kingdom-chrome.mjs';
export {createButtonSource,createTonalButtonSource,renderMarkup,renderPreparedNodes,restoreMovedActions} from './render.mjs';
export {setClickHandler} from './controls.mjs';

export {createMaterialElement as createUIElement,renderMaterialNodes} from './mui-runtime.mjs';
export {createMaterialField as createUIField} from './mui-runtime.mjs';
export {detachMaterialPanel as detachUIPanel} from './mui-runtime.mjs';
export {requestMaterialConfirmation,requestMaterialNotice} from './mui-runtime.mjs';

export {createPanelMount} from './panel-mount.mjs';
export {createAccordion} from './accordion.mjs';

export {usePurchaseContext} from './purchase-context.mjs';

export {useRadarChart} from './radar-chart.mjs';

export {useBattleControls} from './battle-controls.mjs';

export {useCreatureOverview} from './creature-overview.mjs';

export {createCommanderSkillIcon,commanderSkillArt,commanderChoiceMarkup} from './commander-skill.mjs';

export {ratingMarkup,chipMarkup,createChipSource,creatureStatsMarkup,statComparisonMarkup} from './data-display.mjs';

export {createBattleLastSpell} from './battle-last-spell.mjs';
