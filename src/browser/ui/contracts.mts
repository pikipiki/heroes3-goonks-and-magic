export interface ModalContract {
  readonly name: string
  readonly modal?: boolean
  readonly close?: string
}

export interface ScreenContract extends ModalContract {
  readonly selector: string
  readonly header: string
  readonly body?: string
  readonly dock?: string
  readonly status?: string
  readonly return?: string
  readonly modalContent?: string
  readonly headerActions?: string
  readonly extraActions?: string
  readonly dockLimit?: number
  readonly liftDock?: boolean | string
  readonly liftHeader?: boolean
  readonly railHeader?: boolean
  readonly requiredChoice?: boolean
}

export const screenContracts: readonly ScreenContract[] = [
  {
    selector: '#storage-manager',
    name: 'storage',
    body: '.storage-content',
    header: ':scope>header',
    dock: ':scope>footer',
  },
  {
    selector: '.campaign-media-viewer',
    name: 'campaign-media',
    modal: true,
    body: '.campaign-media-scroll',
    header: ':scope>header',
    close: '[data-close]',
  },
  {
    selector: '.session-recovery',
    name: 'session-recovery',
    modal: true,
    body: '.session-recovery-content',
    header: ':scope>header',
    dock: ':scope>footer',
  },
  {
    selector: '.mobile-menu:is([data-kind=lobby],[data-kind=load])',
    name: 'adventure-setup',
    railHeader: true,
    body: '.lobby-scroll',
    header: '.lobby-intro',
    dock: '.lobby-footer',
    close: '[data-ui=back]',
    liftHeader: true,
  },
  { selector: '.mobile-menu', name: 'home', header: ':scope>header' },
  {
    selector: '.mobile-sheet',
    name: 'sheet',
    modal: true,
    header: ':scope>.sheet-head',
    dock: '.army-dock,.building-actions,.recruit-batch-actions,:scope>.ui-action-dock',
    liftDock: '.recruit-batch-actions',
    close: '[data-ui=close-sheet]',
  },
  {
    selector: 'dialog.lobby-picker',
    name: 'scenario-picker',
    modal: true,
    header: ':scope>header',
    dock: ':scope>footer',
    close: '[data-picker-close]',
    return: '[data-picker-back]',
  },
  {
    selector: '#game-menu',
    name: 'game-menu',
    modal: true,
    header: ':scope>header',
    dock: ':scope>.game-menu-return',
    close: '[data-menu=close]',
    return: '.game-menu-return [data-menu=back]',
  },
  {
    selector: '.progression-page',
    name: 'progression',
    modal: true,
    header: ':scope>header',
    dock: ':scope>footer',
    close:
      '[data-army-upgrade-cancel],[data-progression-cancel],[data-troop-action=back],[data-deployment-cancel],[data-troop-close]',
  },
  {
    selector: '.creature-presentation',
    name: 'creature',
    modal: true,
    railHeader: true,
    dockLimit: 3,
    header: '.creature-view-head',
    dock: '.hall-actions,:scope>footer,:scope>.ui-recruit-actions',
    close: '[data-presentation-close]',
    headerActions: '[data-recruit-all]',
  },
  {
    selector: '.mobile-spellbook',
    name: 'spellbook',
    modal: true,
    header: ':scope>header',
    dock: ':scope>footer',
    close: '[data-close-book]',
  },
  {
    selector: '.mobile-mage-guild',
    name: 'mage-guild',
    modal: true,
    railHeader: true,
    body: '.mage-guild-library',
    header: ':scope>header',
    dock: ':scope>.ui-action-dock',
    close: '[data-guild-close]',
    headerActions: '[data-guild-view]',
  },
  {
    selector: '.town-service',
    name: 'town-service',
    modal: true,
    railHeader: true,
    header: ':scope>header',
    dock: ':scope>footer',
    close: '[data-service-back]',
  },
  {
    selector: '.dialog-presentation[data-kind=commander]',
    name: 'commander',
    railHeader: true,
    modal: true,
    modalContent: '.commander-tree',
    header: ':scope>header',
    dock: ':scope>footer',
    close: '[data-dialog-confirm]',
    headerActions: '[data-commander-tree]',
  },
  {
    selector: '.dialog-presentation',
    name: 'message',
    railHeader: true,
    modal: true,
    requiredChoice: true,
    header: ':scope>header',
    dock: ':scope>footer',
    close: '[data-dialog-cancel]',
    headerActions: '[data-commander-tree]',
  },
  {
    selector: '.market-page',
    name: 'marketplace',
    modal: true,
    railHeader: true,
    header: ':scope>.market-header',
    dock: '.market-view-actions',
    close: '[data-market=close]',
    extraActions: '[data-market=trade]',
  },
  {
    selector: '.hero-equipment-page',
    name: 'hero',
    modal: true,
    liftDock: true,
    header: ':scope>.hero-card-head',
    dock: '.hero-army-dock-tools,.hero-artifact-actions',
    close: '[data-hero-close]',
  },
  {
    selector: '.hero-exchange-page',
    name: 'hero-exchange',
    modal: true,
    dockLimit: 4,
    header: ':scope>.exchange-toolbar',
    dock: '.exchange-actions',
    close: '[data-exchange-close]',
  },
  {
    selector: '.online-login',
    name: 'online-login',
    header: 'form>header',
    dock: 'form>.ui-action-dock',
    close: '[data-close]',
    extraActions: 'form>[type=submit]',
  },
  {
    selector: '.online-lobby',
    name: 'online-lobby',
    dockLimit: 1,
    body: '.online-lobby-body',
    header: ':scope>header',
    dock: ':scope>.online-lobby-actions',
    close: '[data-room-action=back]',
    headerActions: '[data-room-action=classic]',
  },
  {
    selector: '.campaign-setup',
    name: 'campaign',
    body: '.campaign-body,.campaign-interlude',
    header: ':scope>header',
    dock: ':scope>footer',
    close: '[data-campaign-back]',
  },
  {
    selector: '.mobile-tavern',
    name: 'tavern',
    modal: true,
    railHeader: true,
    body: '.tavern-heroes',
    status: '.tavern-status',
    header: ':scope>.tavern-header',
    dock: ':scope>.tavern-extras',
    close: '[data-tavern-close]',
  },
  {
    selector: '.battle-result',
    name: 'battle-result',
    modal: true,
    body: '.result-content',
    header: ':scope>header',
    dock: ':scope>.ui-action-dock',
    extraActions: ':scope>[data-result-confirm]',
  },
  {
    selector: '.mithril-panel',
    name: 'mithril',
    modal: true,
    header: ':scope>header',
    dock: ':scope>.ui-action-dock',
    close: '[data-mithril-close]',
  },
  {
    selector: '.cave-builder>section',
    name: 'cave-builder',
    modal: true,
    header: ':scope>header',
    dock: ':scope>footer',
    close: '[data-builder-close]',
  },
  {
    selector: 'dialog:not(.lobby-picker):not(#game-menu)',
    name: 'dialog',
    modal: true,
    header: ':scope>header',
    dock: ':scope>footer',
    close: '[data-close],[data-back],[data-cancel]',
  },
]

export const screenSelector: string = screenContracts
  .map(({ selector }) => selector)
  .join(',')

export const screenContract = (element: Element): ScreenContract | undefined =>
  screenContracts.find(({ selector }) => element.matches(selector))
