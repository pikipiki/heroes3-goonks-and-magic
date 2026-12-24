import { escapeUI } from './ui/primitives.mjs'

export type RoomTranslate = (english: string, french: string) => string

interface OnlineRoom {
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

interface InviteState {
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

interface RoomEntry {
  readonly state: RoomEntryState
  readonly translate: RoomTranslate
  readonly sending?: unknown
  readonly limit?: number
  readonly privateRoom?: boolean
  readonly loadGame?: boolean
}

interface RoomButton {
  readonly primary?: boolean | undefined
  readonly disabled?: boolean | undefined
  readonly pressed?: boolean | undefined
  readonly id?: string | undefined
  readonly details?: string | undefined
}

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

export function sendOnlineRoomAction(action: number, targetId?: string) {
  const module = window.Module
  if (!module?._vcmiOnlineRoomAction) return
  const bytes = new TextEncoder().encode(targetId)
  const pointer = module._malloc(bytes.length)
  if (!pointer) return
  try {
    module.HEAPU8.set(bytes, pointer)
    module._vcmiOnlineRoomAction(action, pointer, bytes.length)
  } finally {
    module._free(pointer)
  }
}

export function onlineRoomButton(
  label: string | number | undefined,
  action: string,
  {
    primary = false,
    disabled = false,
    pressed,
    id: roomId,
    details,
  }: RoomButton = {},
) {
  return `<button type="button"${roomId ? ` data-room-id="${escapeUI(roomId)}"` : ''} data-room-action="${action}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}${disabled ? ' disabled' : ''}${primary ? ' class="primary"' : ''}>${details ? `<span class="lobby-choice-name">${escapeUI(label)}</span><small class="online-scenario-details">${escapeUI(details)}</small>` : escapeUI(label)}</button>`
}

function roomList(
  rooms: readonly OnlineRoom[],
  invited: boolean,
  translate: RoomTranslate,
) {
  return rooms
    .map((room) =>
      onlineRoomButton(
        `${invited ? translate('Invitation from ', 'Invitation de ') : ''}${room.host} · ${room.name || translate('New game', 'Nouvelle partie')} · ${room.size}/${room.limit}`,
        'preview',
        { id: room.id, primary: invited },
      ),
    )
    .join('')
}

export function onlineInviteMarkup(
  state: InviteState,
  query: string,
  requested: ReadonlyMap<string | undefined, number>,
  translate: RoomTranslate,
) {
  const search = query.trim().toLocaleLowerCase()
  const candidates = (state.onlineInviteCandidates || []).filter(
    (player) =>
      !state.onlinePlayers?.includes(player.name) &&
      String(player.name ?? '')
        .toLocaleLowerCase()
        .includes(search),
  )
  const currentTime = Date.now()
  return {
    hasMatches: candidates.length > 0,
    content: candidates
      .map((player) => {
        const pending = (requested.get(player.id) || 0) > currentTime
        const progress = pending ? translate('Sending…', 'Envoi…') : ''
        const status = player.invited
          ? translate('Invited', 'Invité')
          : progress
        return `<div data-invite-name="${escapeUI(player.name)}">${onlineRoomButton(
          status ? `${player.name} · ${status}` : player.name,
          'send-invite',
          { id: player.id, disabled: player.invited || pending },
        )}</div>`
      })
      .join(''),
  }
}

function browserMarkup({ state, translate }: RoomEntry) {
  const invitations = roomList(state.onlineInvites || [], true, translate)
  const rooms = roomList(state.onlineRooms || [], false, translate)
  return {
    body: `<section><h3>${translate('Invitations', 'Invitations')}</h3><div class="online-list">${invitations || `<p>${translate('Invitations from your friends will appear here.', 'Les invitations de tes amis apparaîtront ici.')}</p>`}</div></section>
        <section><h3>${translate('Public rooms', 'Salons publics')}</h3><div class="online-list">${rooms || `<p>${translate('No public rooms available.', 'Aucun salon public disponible.')}</p>`}</div></section>`,
    footer: onlineRoomButton(
      translate('Create game', 'Créer une partie'),
      'create',
      { primary: true },
    ),
  }
}

function creationMarkup(entry: RoomEntry) {
  const { state, translate, sending, limit, privateRoom, loadGame } = entry
  const busy = state.onlineCreating || Boolean(sending)
  const seats = Array.from({ length: 7 }, (_unused, index) => {
    const count = index + 2
    return onlineRoomButton(count, 'limit', {
      pressed: limit === count,
      disabled: busy,
      id: String(count),
    })
  }).join('')
  return {
    body: `<section><h3>${translate('Players, including you', 'Joueurs, toi compris')}</h3><div class="online-player-count">${seats}</div></section>
        <section><h3>${translate('Room access', 'Accès au salon')}</h3><div class="online-pair">${onlineRoomButton(translate('Private', 'Privé'), 'private', { pressed: privateRoom, disabled: busy })}${onlineRoomButton(translate('Public', 'Public'), 'public', { pressed: !privateRoom, disabled: busy })}</div></section>
        <section><h3>${translate('Game mode', 'Mode de jeu')}</h3><div class="online-pair">${onlineRoomButton(translate('New game', 'Nouvelle partie'), 'new', { pressed: !loadGame, disabled: busy })}${onlineRoomButton(translate('Load game', 'Charger une partie'), 'load', { pressed: loadGame, disabled: busy })}</div></section>`,
    footer: onlineRoomButton(
      busy
        ? translate('Creating room…', 'Création du salon…')
        : translate('Create room', 'Créer le salon'),
      'confirm-room',
      { primary: true, disabled: busy },
    ),
  }
}

function previewMarkup({ state, translate, sending }: RoomEntry) {
  const room = state.onlinePreview
  return {
    body: `<section><h3>${escapeUI(room?.name || room?.host || '')}</h3><p>${escapeUI(room ? `${room.host} · ${room.size}/${room.limit}` : '')}</p><p role="status">${escapeUI(state.onlineJoinError || translate('Ready to join.', 'Tu peux rejoindre le salon.'))}</p></section>`,
    footer: onlineRoomButton(
      sending
        ? translate('Joining…', 'Connexion…')
        : translate('Join room', 'Rejoindre'),
      'join',
      {
        primary: true,
        disabled: Boolean(sending) || Boolean(state.onlineJoinError) || !room,
      },
    ),
  }
}

export function onlineRoomEntryMarkup(view: string, entry: RoomEntry) {
  if (view === 'browser') return browserMarkup(entry)
  if (view === 'create') return creationMarkup(entry)
  return previewMarkup(entry)
}
