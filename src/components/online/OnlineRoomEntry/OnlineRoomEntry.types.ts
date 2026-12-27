export interface OnlineRoomActionView {
  readonly label: string
  readonly action: string
  readonly identifier?: string
  readonly primary?: boolean
  readonly disabled?: boolean
  readonly pressed?: boolean
}

export interface OnlineRoomChoiceSection {
  readonly heading: string
  readonly layout: string
  readonly actions: readonly OnlineRoomActionView[]
  readonly emptyLabel?: string
}

export interface OnlineRoomPreviewView {
  readonly heading: string
  readonly summary: string
  readonly status: string
}

export interface OnlineRoomEntryProps {
  readonly sections: readonly OnlineRoomChoiceSection[]
  readonly preview: OnlineRoomPreviewView | null
}
