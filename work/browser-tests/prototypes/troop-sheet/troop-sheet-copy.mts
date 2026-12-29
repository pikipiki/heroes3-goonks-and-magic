const french = new URLSearchParams(location.search).get('lang') !== 'en'
export const language = french ? 'fr' : 'en'
export const text = (frenchText: string, englishText: string): string =>
  french ? frenchText : englishText

export const copy = {
  title: text('Paingpaing, Empereur des nez', 'Paingpaing, Emperor of Noses'),
  subtitle: text(
    '334 créatures · Valeurs de démonstration',
    '334 creatures · Demo values',
  ),
  stats: text('Statistiques', 'Statistics'),
  currentStats: text('Statistiques actuelles', 'Current statistics'),
  description: text('Description', 'Description'),
  sheet: text('Fiche de troupe', 'Troop sheet'),
  open: text('Ouvrir la fiche de troupe', 'Open troop sheet'),
  artwork: text(
    'Paingpaing en armure dorée',
    'Paingpaing wearing golden armor',
  ),
  attack: text('Attaque', 'Attack'),
  defense: text('Défense', 'Defense'),
  damage: text('Dégâts', 'Damage'),
  health: text('Points de vie', 'Hit points'),
  healthShort: text('PV', 'HP'),
  speed: text('Vitesse', 'Speed'),
  rank: text('Rang', 'Rank'),
  current: text('actuel', 'current'),
  preview: text('aperçu', 'preview'),
  achieved: text('atteint', 'reached'),
  selected: text('sélectionné', 'selected'),
  power: text('Pouvoir', 'Ability'),
  retaliation: text('Riposte supplémentaire', 'Additional retaliation'),
  included: text(
    'Bonus inclus dans les valeurs actuelles.',
    'Bonuses included in current values.',
  ),
  expected: text(
    'Gains par rapport au rang actuel.',
    'Gains over the current rank.',
  ),
  previous: text('Bonus cumulés à ce rang.', 'Total bonuses at this rank.'),
  noBonus: text('Aucun bonus de statistique.', 'No stat bonuses.'),
  experience: text('Expérience de la troupe', 'Troop experience'),
  remaining: text('restants', 'remaining'),
  threshold: text('seuil à', 'threshold at'),
  untilRank: text('Vers le rang', 'Toward rank'),
  perCreature: text('par créature', 'per creature'),
  strengths: text('Les 5 forces', 'The five strengths'),
  strengthsLabel: text(
    'Les 5 forces de la troupe. Les chiffres exacts figurent dans les statistiques.',
    'The five troop strengths. Exact values are provided in the statistics.',
  ),
  slider: text('Explorer les rangs', 'Explore ranks'),
}

export function descriptionMarkup() {
  return `<div class="troop-sheet__description">
    <section aria-labelledby="troop-story">
      <h3 id="troop-story">${copy.description}</h3>
      <p>${text(
        'Armure impériale de peluche et coups de nez au corps à corps. Paingpaing porte sa couronne jusque sur le champ de bataille, où on le reconnaît à ses épaulières dorées et à sa cape brodée.',
        'Imperial plush armor and close-range nose strikes. Paingpaing wears his crown on the battlefield, where his golden shoulder plates and embroidered cape make him easy to recognize.',
      )}</p>
      <p>${text(
        'Dans les chroniques de la cour, on raconte que ses gardes lui ont offert une épée de cérémonie pour son couronnement. Il l’a laissée au palais. Depuis, son portrait officiel le montre les mains libres et le nez levé, en souvenir de cette tradition impériale.',
        'The court chronicles say his guards gave him a ceremonial sword for his coronation. He left it at the palace. His official portrait has shown him ever since with empty hands and his nose held high, in honor of that imperial tradition.',
      )}</p>
      <p>${text(
        'Ses intendants entretiennent deux armures, l’une pour les audiences et l’autre pour les batailles. Au fil des générations, leurs broderies ont changé de couleur, mais la couronne et les grandes épaulières sont restées les mêmes.',
        'His stewards look after two suits of armor, one for audiences and one for battles. The embroidery has changed color over the generations, while the crown and broad shoulder plates have stayed the same.',
      )}</p>
    </section>
    <section class="troop-sheet__ability" aria-labelledby="troop-abilities">
      <h3 id="troop-abilities">${text('Capacité spéciale', 'Special ability')}</h3>
      <h4>${text('Double frappe', 'Double strike')}</h4>
      <p>${text('Attaque deux fois.', 'Attacks twice.')}</p>
    </section>
  </div>`
}
