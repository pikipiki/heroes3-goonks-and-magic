export type RoomTranslate = (english: string, french: string) => string

export interface OnlineRoom {
  readonly id?: string
  readonly host?: string
  readonly name?: string
  readonly size?: number
  readonly limit?: number
}

export interface InviteCandidate {
  readonly id: string
  readonly name?: string
  readonly invited?: boolean
}

export interface RoomEntryState {
  readonly onlineInvites?: readonly OnlineRoom[]
  readonly onlineRooms?: readonly OnlineRoom[]
  readonly onlineCreating?: boolean
  readonly onlineInviteCandidates?: readonly InviteCandidate[]
  readonly onlinePlayers?: readonly string[]
}

export interface RoomButtonOptions {
  readonly primary?: boolean
  readonly disabled?: boolean
  readonly pressed?: boolean
  readonly id?: string
  readonly details?: string
}

export declare function onlineRoomTitle(
  view: string,
  translate: RoomTranslate,
): string | undefined
export declare function onlineUnconfirmedMessage(
  choosingScenario: boolean,
  translate: RoomTranslate,
): string
export declare function sendOnlineRoomAction(
  action: number,
  targetId: string | undefined,
): void
export declare function onlineRoomButton(
  label: string,
  action: string,
  options?: RoomButtonOptions,
): string
export declare function onlineInviteMarkup(
  state: RoomEntryState,
  query: string,
  requested: ReadonlyMap<string | undefined, number>,
  translate: RoomTranslate,
): { readonly hasMatches: boolean; readonly content: string }
export declare function onlineRoomEntryMarkup(
  view: string,
  options: {
    readonly state: RoomEntryState
    readonly translate: RoomTranslate
    readonly sending: string
    readonly limit: number
    readonly privateRoom: boolean
    readonly loadGame: boolean
  },
): { readonly body: string; readonly footer: string }
