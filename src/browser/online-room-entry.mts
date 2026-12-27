export { sendOnlineRoomAction } from './engine/engine-texts.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import { escapeUI } from './ui/primitives.mjs'

export type {
  RoomEntryState,
  RoomTranslate,
} from './online-room-entry.types.mjs'

import type { OnlineInviteCandidateView } from '../components/online/OnlineInviteCandidates/OnlineInviteCandidates.types.js'
import type { OnlineRoomActionView } from '../components/online/OnlineRoomEntry/OnlineRoomEntry.types.js'
import type {
  EntryPresentation,
  InviteState,
  OnlinePlayer,
  OnlineRoom,
  RoomButton,
  RoomEntry,
  RoomTranslate,
} from './online-room-entry.types.mjs'

const MINIMUM_SEATS = 2
const SEAT_CHOICES = 7

export function onlineRoomTitle(view: string, translate: RoomTranslate) {
  const titles: Readonly<Record<string, string>> = {
    browser: translate('Rooms and invitations', 'Salons et invitations'),
    create: translate('Create a room', 'Créer un salon'),
    preview: translate('Join a room', 'Rejoindre un salon'),
    match: translate('Your room', 'Ton salon'),
    invite: translate('Invite players', 'Inviter des joueurs'),
    scenario: translate('Choose a scenario', 'Choisir un scénario'),
  }

  return titles[view]
}

export function onlineUnconfirmedMessage(
  choosingScenario: unknown,
  translate: RoomTranslate,
) {
  return choosingScenario
    ? translate(
        'The game did not confirm this scenario. Try again or choose another one.',
        'Le jeu n’a pas confirmé ce scénario. Réessaie ou choisis-en un autre.',
      )
    : translate(
        'No answer from the game yet. Wait a moment or try again.',
        'Le jeu n’a pas encore répondu. Patiente un instant ou réessaie.',
      )
}

export function onlineRoomButton(
  label: string | number | undefined,
  action: string,
  { primary = false, disabled = false }: RoomButton = {},
) {
  return `<button type="button" data-room-action="${action}"${disabled ? ' disabled' : ''}${primary ? ' class="primary"' : ''}>${escapeUI(label)}</button>`
}

function candidateInvitation(
  player: OnlinePlayer,
  pending: boolean,
): OnlineInviteCandidateView {
  const language = getLanguage()
  const name = player.name ?? ''
  const progress = pending
    ? readMessage('onlineRoom.inviteSending', language)
    : ''
  const status = player.invited
    ? readMessage('onlineRoom.invited', language)
    : progress
  const label = status ? `${player.name} · ${status}` : name
  const disabled = Boolean(player.invited) || pending
  const identifier = player.id

  if (!identifier) {
    return { name, label, disabled }
  }

  return { name, label, disabled, identifier }
}

export function onlineInviteCandidates(
  state: InviteState,
  query: string,
  requested: ReadonlyMap<string | undefined, number>,
): readonly OnlineInviteCandidateView[] {
  const search = query.trim().toLocaleLowerCase()
  const candidates = (state.onlineInviteCandidates || []).filter(
    (player) =>
      !state.onlinePlayers?.includes(player.name) &&
      String(player.name ?? '')
        .toLocaleLowerCase()
        .includes(search),
  )
  const currentTime = Date.now()

  return candidates.map((player) => {
    const pending = (requested.get(player.id) || 0) > currentTime

    return candidateInvitation(player, pending)
  })
}

function roomAction(room: OnlineRoom, invited: boolean): OnlineRoomActionView {
  const language = getLanguage()
  const invitation = readMessage('onlineRoom.invitationFrom', language)
  const prefix = invited ? `${invitation} ` : ''
  const defaultName = readMessage('onlineRoom.newGame', language)
  const name = room.name || defaultName
  const label = `${prefix}${room.host} · ${name} · ${room.size}/${room.limit}`

  return { label, action: 'preview', identifier: room.id, primary: invited }
}

function browserEntry({ state }: RoomEntry): EntryPresentation {
  const language = getLanguage()
  const invitations = (state.onlineInvites ?? []).map((room) =>
    roomAction(room, true),
  )
  const rooms = (state.onlineRooms ?? []).map((room) => roomAction(room, false))
  const invitationsHeading = readMessage('onlineRoom.invitations', language)
  const roomsHeading = readMessage('onlineRoom.publicRooms', language)
  const noInvitations = readMessage('onlineRoom.noInvitations', language)
  const noRooms = readMessage('onlineRoom.noPublicRooms', language)
  const createLabel = readMessage('onlineRoom.createGame', language)
  const sections = [
    {
      heading: invitationsHeading,
      layout: 'online-list',
      actions: invitations,
      emptyLabel: noInvitations,
    },
    {
      heading: roomsHeading,
      layout: 'online-list',
      actions: rooms,
      emptyLabel: noRooms,
    },
  ]
  const body = { sections, preview: null }
  const footer = { label: createLabel, action: 'create', primary: true }

  return { body, footer }
}

function creationEntry(entry: RoomEntry): EntryPresentation {
  const { state, sending, limit, privateRoom, loadGame } = entry
  const language = getLanguage()
  const busy = Boolean(state.onlineCreating || sending)
  const seats = Array.from({ length: SEAT_CHOICES }, (_unused, index) => {
    const count = index + MINIMUM_SEATS
    const label = String(count)
    const pressed = limit === count

    return {
      label,
      action: 'limit',
      pressed,
      disabled: busy,
      identifier: label,
    }
  })
  const privacy = [
    {
      label: readMessage('onlineRoom.private', language),
      action: 'private',
      pressed: privateRoom,
      disabled: busy,
    },
    {
      label: readMessage('onlineRoom.public', language),
      action: 'public',
      pressed: !privateRoom,
      disabled: busy,
    },
  ]
  const modes = [
    {
      label: readMessage('onlineRoom.newGame', language),
      action: 'new',
      pressed: !loadGame,
      disabled: busy,
    },
    {
      label: readMessage('onlineRoom.loadGame', language),
      action: 'load',
      pressed: loadGame,
      disabled: busy,
    },
  ]
  const seatsHeading = readMessage('onlineRoom.playerCount', language)
  const privacyHeading = readMessage('onlineRoom.roomAccess', language)
  const modeHeading = readMessage('onlineRoom.gameMode', language)
  const sections = [
    { heading: seatsHeading, layout: 'online-player-count', actions: seats },
    { heading: privacyHeading, layout: 'online-pair', actions: privacy },
    { heading: modeHeading, layout: 'online-pair', actions: modes },
  ]
  const footerKey = busy ? 'onlineRoom.creatingRoom' : 'onlineRoom.createRoom'
  const label = readMessage(footerKey, language)
  const body = { sections, preview: null }
  const footer = {
    label,
    action: 'confirm-room',
    primary: true,
    disabled: busy,
  }

  return { body, footer }
}

function previewEntry({ state, sending }: RoomEntry): EntryPresentation {
  const room = state.onlinePreview
  const language = getLanguage()
  const heading = room?.name || room?.host || ''
  const summary = room ? `${room.host} · ${room.size}/${room.limit}` : ''
  const readyLabel = readMessage('onlineRoom.readyToJoin', language)
  const status = state.onlineJoinError || readyLabel
  const busy = Boolean(sending)
  const unavailable = Boolean(state.onlineJoinError) || !room
  const disabled = busy || unavailable
  const footerKey = busy ? 'onlineRoom.joining' : 'onlineRoom.joinRoom'
  const label = readMessage(footerKey, language)
  const preview = { heading, summary, status }
  const body = { sections: [], preview }
  const footer = { label, action: 'join', primary: true, disabled }

  return { body, footer }
}

export function onlineRoomEntry(
  view: string,
  entry: RoomEntry,
): EntryPresentation {
  if (view === 'browser') {
    return browserEntry(entry)
  }

  if (view === 'create') {
    return creationEntry(entry)
  }

  return previewEntry(entry)
}
