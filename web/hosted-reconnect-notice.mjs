import { openMaterialStatus } from './ui/material-components.mjs'

const texts = {
  fr: {
    stop: 'Revenir au menu',
    resume: 'Reprendre la partie',
    here: 'Reprendre ici',
    close: 'Fermer',
    reconnecting: 'Reconnexion',
    lostTitle: 'Connexion perdue',
    kept: 'La partie reste dans « Mes parties ».',
    waiting: 'La connexion a été coupée. Le jeu te reconnecte.',
    offline: 'Pas de connexion Internet. Le jeu réessaie dès son retour.',
    starting: 'Le serveur prépare la partie…',
    busy: 'Une autre partie utilise le serveur. Le jeu réessaie.',
    loading: 'Chargement de la partie…',
    refused:
      'Le serveur n’accepte pas encore ton retour, par exemple pendant un combat. Le jeu réessaie.',
    lost: 'La connexion à la partie a été coupée.',
    replacedTitle: 'Partie ouverte ailleurs',
    replaced: 'Ta place est utilisée sur un autre appareil ou un autre onglet.',
    expiredTitle: 'Partie indisponible',
    expired: 'La partie est terminée ou ton accès a expiré.',
    checkTitle: 'Connexion rétablie',
    check:
      'Ta dernière action n’a peut-être pas été enregistrée. Vérifie avant de la refaire.',
    watch: 'Voir le combat',
    battleTitle: 'Retour au combat',
    battle:
      'Le jeu rejoue les coups déjà joués, avec les mêmes résultats. Le combat continue ensuite là où il en était.',
  },
  en: {
    stop: 'Return to menu',
    resume: 'Resume match',
    here: 'Resume here',
    close: 'Close',
    reconnecting: 'Reconnecting',
    lostTitle: 'Connection lost',
    kept: 'The match stays in “My games”.',
    waiting: 'The connection was cut. The game is reconnecting you.',
    offline: 'No internet connection. The game will retry when it returns.',
    starting: 'The server is preparing the match…',
    busy: 'Another match is using the server. The game will retry.',
    loading: 'Loading the match…',
    refused:
      'The server cannot let you back in yet, for example during a battle. The game will retry.',
    lost: 'The connection to the match was cut.',
    replacedTitle: 'Match open elsewhere',
    replaced: 'Your seat is in use on another device or tab.',
    expiredTitle: 'Match unavailable',
    expired: 'The match is over or your access has expired.',
    checkTitle: 'Connection restored',
    check:
      'Your last action may not have been recorded. Check before repeating it.',
    watch: 'Watch the battle',
    battleTitle: 'Back to the battle',
    battle:
      'The game replays the moves already made, with the same results. The battle then continues where it was.',
  },
}
const questions = {
  lost: { title: 'lostTitle', confirm: 'resume' },
  replaced: { title: 'replacedTitle', confirm: 'here' },
}
const answers = {
  expired: { title: 'expiredTitle', confirm: 'close' },
  check: { title: 'checkTitle', confirm: 'close' },
  battle: { title: 'battleTitle', confirm: 'watch' },
}

function describe(kind, text, { resume, stop, close }) {
  const leave = { label: text.stop, onClick: stop }
  if (questions[kind]) {
    const { title, confirm } = questions[kind]
    return {
      title: text[title],
      message: `${text[kind]} ${text.kept}`,
      actions: [
        leave,
        { label: text[confirm], primary: true, onClick: resume },
      ],
    }
  }
  if (answers[kind]) {
    const { title, confirm } = answers[kind]
    return {
      title: text[title],
      message: text[kind],
      actions: [{ label: text[confirm], primary: true, onClick: close }],
    }
  }
  return {
    title: text.reconnecting,
    message: `${text[kind]} ${text.kept}`,
    busy: true,
    actions: [leave],
  }
}

export function createReconnectNotice(language, handlers) {
  let dialog
  return {
    show(kind) {
      const content = describe(kind, texts[language()], handlers)
      if (dialog) dialog.update(content)
      else dialog = openMaterialStatus(content)
    },
    close() {
      dialog?.close()
      dialog = undefined
    },
  }
}
