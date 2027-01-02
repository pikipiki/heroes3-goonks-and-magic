export const initial = {
  available: true,
  canAct: true,
  hero: 1,
  town: 2,
  remaining: 4,
}
const occupied = {
  building: 30,
  name: 'Habitation',
  gold: 500,
  salvage: [2, 0, 1, 0, 0, 0],
  enabled: true,
  occupants: 16,
  evacuationGold: 300,
  fightEnabled: true,
}
const ghostCosts = Array.from({ length: 5 }, (_entry, index) => ({
  count: index + 1,
  enabled: true,
  cost: [0, 0, 0, 0, 0, 0, 500 * (index + 1)],
}))
const ruins = {
  ruined: true,
  ghosts: 5,
  ghostArmySpace: true,
  ghostRecruitment: ghostCosts,
  rebuildReady: false,
  rebuildReason: 'Recrute les fantômes avant de reconstruire.',
  rebuildGold: 500,
  rebuildFactions: [0, 1],
}
const grail = {
  building: 26,
  name: 'Graal',
  gold: 11000,
  salvage: [],
  enabled: false,
}
export const scenarios = {
  evacuate: {
    data: { buildings: [occupied] },
    action: { fr: /^Évacuer/, en: /^Evacuate/ },
    command: [103, 1, 2, 0, 30, 1],
    received: { remaining: 3, buildings: [] },
  },
  'fight-occupants': {
    data: { buildings: [occupied], movementCost: 200 },
    action: { fr: /^Combattre les occupants/, en: /^Fight the occupants/ },
    command: [103, 1, 2, 1, 30, 0],
    received: null,
  },
  'recruit-ghosts': {
    data: ruins,
    action: { fr: /^Recruter 2 fantômes/, en: /^Recruit 2 ghosts/ },
    command: [103, 1, 2, 4, 2, 0],
    received: { ...ruins, ghosts: 3, ghostRecruitment: ghostCosts.slice(0, 3) },
  },
  'army-full': {
    data: {
      ...ruins,
      ghostArmySpace: false,
      ghostRecruitment: ghostCosts.map((choice) => ({
        ...choice,
        enabled: false,
      })),
    },
    disabled: { fr: /^Recruter 2 fantômes/, en: /^Recruit 2 ghosts/ },
    text: {
      fr: 'Libère une place dans ton armée pour les recruter.',
      en: 'Free a slot in your army to recruit them.',
    },
  },
  rebuild: {
    data: { ...ruins, ghosts: 0, rebuildReady: true },
    action: { fr: /^Château$/, en: /^Castle$/ },
    command: [103, 1, 2, 2, 0, 0],
    received: { buildings: [], ruined: false },
  },
  'rebuild-waiting': {
    data: { ...ruins, ghosts: 0, rebuildReason: '', rebuildReadyDay: 4 },
    disabled: { fr: /^Château$/, en: /^Castle$/ },
    text: {
      fr: 'Reconstruction disponible au prochain tour indiqué : 4.',
      en: 'Rebuilding is available on the indicated next turn: 4.',
    },
  },
  'recover-grail': {
    data: {
      buildings: [
        { ...grail, recoverGrailAvailable: true, recoverGrailGold: 11000 },
      ],
    },
    action: { fr: /^Récupérer le Graal/, en: /^Recover the Grail/ },
    command: [103, 1, 2, 0, 26, 1],
    received: { remaining: 3, buildings: [] },
  },
  'grail-dependency': {
    data: {
      buildings: [
        {
          ...grail,
          recoverGrailAvailable: false,
          reason: 'Un bâtiment dépend du Graal.',
        },
      ],
    },
    absent: { fr: /^Récupérer le Graal/, en: /^Recover the Grail/ },
    text: {
      fr: 'Un bâtiment dépend du Graal.',
      en: 'Un bâtiment dépend du Graal.',
    },
  },
}
