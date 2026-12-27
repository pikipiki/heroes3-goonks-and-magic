import type {
  OnlineRoomActionView,
  OnlineRoomEntryProps,
} from '../components/online/OnlineRoomEntry/OnlineRoomEntry.types.js'

export type RoomTranslate = (english: string, french: string) => string

export interface OnlineRoom {
  readonly id: string
  readonly host: string
  readonly name?: string
  readonly size: number
  readonly limit: number
}

interface OnlinePlayer {
  readonly id: string
  readonly name?: string
  readonly invited?: boolean
}

export interface InviteState {
  readonly onlineInviteCandidates?: readonly OnlinePlayer[]
  readonly onlinePlayers?: readonly (string | undefined)[]
}

export interface RoomEntryState extends InviteState {
  readonly onlineInvites?: readonly OnlineRoom[]
  readonly onlineRooms?: readonly OnlineRoom[]
  readonly onlineCreating?: boolean
  readonly onlinePreview?: OnlineRoom | null
  readonly onlineJoinError?: string
}

export interface RoomEntry {
  readonly state: RoomEntryState
  readonly sending: string
  readonly limit: number
  readonly privateRoom: boolean
  readonly loadGame: boolean
}

export interface EntryPresentation {
  readonly body: OnlineRoomEntryProps
  readonly footer: OnlineRoomActionView
}

export interface RoomButton {
  readonly primary?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly id?: string | undefined
}
