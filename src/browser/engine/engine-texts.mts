type SendAnswer = (queryId: number, selection: number, text: number) => void

interface TextMemory {
  readonly HEAPU8: Uint8Array
  readonly _malloc: (size: number) => number
  readonly _free: (pointer: number) => void
}

export type CampaignModule =
  | (TextMemory & {
      readonly _vcmiMobileCampaignReply?: SendAnswer
      readonly _vcmiMobileCampaignDraft?: SendAnswer
    })
  | {
      readonly _vcmiMobileCampaignReply?: undefined
      readonly _vcmiMobileCampaignDraft?: undefined
    }

export interface CampaignAnswer {
  readonly queryId: number
  readonly selection: number
  readonly text: string
}

const largestInteger = 2147483647
const smallestInteger = -2147483648
const answerLimit = 2048
const playerNameLimit = 80

function lendText(
  memory: TextMemory,
  bytes: Uint8Array,
  size: number,
  use: (pointer: number) => void,
) {
  const pointer = memory._malloc(size)
  if (!pointer) return false

  try {
    memory.HEAPU8.set(bytes, pointer)
    use(pointer)

    return true
  } finally {
    memory._free(pointer)
  }
}

const isInteger = (value: number, lowest: number) =>
  Number.isInteger(value) && value >= lowest && value <= largestInteger

const isValidAnswer = ({ queryId, selection, text }: CampaignAnswer) =>
  isInteger(queryId, 0) &&
  isInteger(selection, smallestInteger) &&
  typeof text === 'string' &&
  !text.includes('\0')

function sendAnswer(
  answer: CampaignAnswer,
  engine: TextMemory,
  send: SendAnswer,
) {
  if (!isValidAnswer(answer)) return false

  const { queryId, selection, text } = answer
  const bytes = new TextEncoder().encode(text)
  if (bytes.length > answerLimit) return false

  return lendText(engine, bytes, bytes.length + 1, (pointer) => {
    engine.HEAPU8[pointer + bytes.length] = 0
    send(queryId, selection, pointer)
  })
}

export function sendCampaignDialogReply(
  answer: CampaignAnswer,
  engine: CampaignModule | null | undefined = window.Module,
) {
  if (!engine?._vcmiMobileCampaignReply) return false

  return sendAnswer(answer, engine, engine._vcmiMobileCampaignReply)
}

export function sendCampaignDialogDraft(
  answer: CampaignAnswer,
  engine: CampaignModule | null | undefined = window.Module,
) {
  if (!engine?._vcmiMobileCampaignDraft) return false

  return sendAnswer(answer, engine, engine._vcmiMobileCampaignDraft)
}

export function sendPlayerName(name: string, beforeSending: () => void) {
  const bytes = new TextEncoder().encode(name)
  const engine = window.Module
  if (bytes.length > playerNameLimit || !engine?._vcmiOnlineLogin) return false

  return lendText(engine, bytes, bytes.length + 1, (pointer) => {
    beforeSending()
    engine._vcmiOnlineLogin?.(pointer, bytes.length)
  })
}

export const canManageRooms = () =>
  Boolean(window.Module?._vcmiOnlineRoomAction)

export function sendOnlineRoomAction(action: number, targetId?: string) {
  const engine = window.Module
  if (!engine?._vcmiOnlineRoomAction) return

  const bytes = new TextEncoder().encode(targetId)
  lendText(engine, bytes, bytes.length, (pointer) =>
    engine._vcmiOnlineRoomAction?.(action, pointer, bytes.length),
  )
}

export const canPreviewMaps = () =>
  Boolean(globalThis.Module?._vcmiMobilePreviewMap)

export function requestMapPreview(name: string) {
  const engine = globalThis.Module
  if (!engine?._vcmiMobilePreviewMap) return

  const size = engine.lengthBytesUTF8(name) + 1
  const pointer = engine._malloc(size)
  try {
    engine.stringToUTF8(name, pointer, size)
    engine._vcmiMobilePreviewMap(pointer)
  } finally {
    engine._free(pointer)
  }
}
