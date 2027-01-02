import {
  unit,
  heroWindow,
  families,
  lockedHallFamilies,
  adibouHallFamilies,
} from './matrix-models.mts'
import type { ScreenDefinition } from './material-screen-cases.types.mts'

function equipmentName(slot: number): string {
  return slot === 16 ? 'Catapult' : 'Spellbook'
}

export const heroesCases: ScreenDefinition[] = [
  ...['army', 'worn', 'skills'].map<ScreenDefinition>((activeTab) => [
    'hero-' + activeTab,
    { mode: 'hero', heroWindow },
    `[data-hero-tab=${activeTab}]`,
  ]),
  [
    'hero-backpack',
    {
      mode: 'hero',
      heroWindow: {
        ...heroWindow,
        backpack: [
          { slot: 19, name: 'Globe de Vulnérabilité', icon: 0 },
          { slot: 20, name: 'Rondache du Roi Gnoll', icon: 1 },
          {
            slot: 21,
            name: 'Pendentif de la Couronne impériale de cristal',
            icon: 2,
          },
        ],
      },
    },
    '[data-hero-tab=backpack]',
  ],
  [
    'hero-worn-filled',
    {
      mode: 'hero',
      heroWindow: {
        ...heroWindow,
        slots: heroWindow.slots.map((slot) =>
          [16, 17].includes(slot.slot)
            ? {
                ...slot,
                name: equipmentName(slot.slot),
                icon: 0,
                movable: false,
                description: unit.description,
              }
            : slot,
        ),
      },
    },
    '[data-hero-tab=worn]',
  ],
  [
    'hero-catapult',
    {
      mode: 'hero',
      heroWindow: {
        ...heroWindow,
        slots: heroWindow.slots.map((slot) =>
          slot.slot === 16
            ? {
                ...slot,
                name: 'Catapult',
                icon: 0,
                movable: false,
                description: 'Catapult effects. ' + unit.description.repeat(5),
              }
            : slot,
        ),
      },
    },
    '[data-hero-tab=worn]',
    '[data-hero-slot="16"]',
  ],
  [
    'hero-army-selected',
    { mode: 'hero', troopEquipment: true, heroWindow },
    '[data-hero-tab=army]',
    '[data-army-slot="0"]',
  ],
  [
    'hero-army-split',
    { mode: 'hero', troopEquipment: true, heroWindow },
    '[data-hero-tab=army]',
    '[data-army-slot="0"]',
    '#hero-army-split',
  ],
  ['creature', { mode: 'creature', creatureUnit: unit }],
  [
    'creature-upgrades',
    {
      mode: 'creature',
      creatureUnit: unit,
      creatureUpgrades: [
        { ...unit, id: 1, name: 'Halberdier', affordable: true },
      ],
    },
  ],
  [
    'hall',
    {
      mode: 'fort',
      fortRows: [],
      fortFamilies: families,
      previewUnits: [],
      buildings: [],
    },
  ],
  [
    'hall-locked',
    {
      mode: 'fort',
      fortRows: [],
      fortFamilies: lockedHallFamilies,
      previewUnits: [],
      buildings: [{ id: 151, name: 'Ancestral dwelling', built: false }],
    },
    '[data-family-select="2"]',
  ],
  [
    'hall-adibou-sold-out',
    {
      mode: 'fort',
      fortRows: [],
      fortFamilies: adibouHallFamilies,
      previewUnits: [],
      buildings: [],
    },
  ],
  [
    'recruit',
    {
      mode: 'recruit',
      recruitUnit: unit,
      previewUnits: [
        { ...unit, upgradeRank: 1 },
        { ...unit, id: 1, name: 'Royal Pikeman', upgradeRank: 2 },
        { ...unit, id: 2, name: 'Ancestral Diamond Pikeman', upgradeRank: 3 },
      ],
      recruitAmount: 1,
      recruitMaximum: 15,
    },
  ],
  [
    'recruit-single',
    {
      mode: 'recruit',
      recruitUnit: unit,
      previewUnits: [unit],
      recruitAmount: 1,
      recruitMaximum: 15,
    },
  ],
]
