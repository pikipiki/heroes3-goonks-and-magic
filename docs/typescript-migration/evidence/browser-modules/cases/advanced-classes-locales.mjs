import { oddValues } from '../inputs.mjs'

const roles = [...Array.from({ length: 32 }, (_, role) => role - 1), '4', '04']
const pieces = [
  'Helmet of the Commander',
  'Casque du commandant',
  'Precious Longsword',
  'Épée longue précieuse',
  'Boots of Quicksand',
  'Bottes des sables mouvants',
  'Round Shield of the Commander',
  'Bouclier rond du commandant',
  'Glittering Surcoat of Quicksand',
  'Surcot scintillant des sables mouvants',
  'Crystal Ring of Magic',
  'Anneau magique de cristal',
  'Noble Ring of Quicksand',
  'Anneau noble des sables mouvants',
  'Commander’s Brooch',
  'Broche du commandant',
  'Royal Armor',
  'Armure royale',
  'Ring of 5 HP',
  'Anneau de 5 PV',
]

export default function* advancedClassesLocaleCases() {
  for (const french of [true, false]) {
    yield [`title ${french}`, (module) => module.commanderCareerCopy(french)]
    for (const role of [...roles, ...oddValues])
      yield [
        `role ${String(role)} ${french}`,
        (module) =>
          module.careerChoiceName({ career: { role }, label: 'Own' }, french),
      ]
    for (const choice of [{ label: 'Own' }, { career: null, label: 'Own' }, {}])
      yield [
        `choice ${JSON.stringify(choice)} ${french}`,
        (module) => module.careerChoiceName(choice, french),
      ]
    for (const name of [...pieces, ...oddValues])
      yield [
        `piece ${String(name)} ${french}`,
        (module) => module.artifactPieceName(name, french),
      ]
  }
}
