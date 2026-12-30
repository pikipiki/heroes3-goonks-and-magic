export type SignalTarget = Pick<EventTarget, 'dispatchEvent'>
export type FocusableSignalTarget = SignalTarget & Pick<HTMLElement, 'focus'>
export type DetachedSignalTarget = SignalTarget & Pick<Node, 'isConnected'>

export type WindowSignal =
  'blur' | 'focus' | 'orientationchange' | 'pageshow' | 'resize'

export type PlaybackSignal =
  'ended' | 'loadedmetadata' | 'pause' | 'play' | 'timeupdate'

export type GameSignal =
  | 'goonk-artifacts'
  | 'goonk-autosave-status'
  | 'goonk-battle-loss-preference'
  | 'goonk-hd-portraits'
  | 'goonk-language'
  | 'goonk-map-preview'
  | 'goonk-mobile-mounted'
  | 'goonk-notice'
  | 'goonk-open-hosted-match'
  | 'goonk-portraits'
  | 'goonk-state'
