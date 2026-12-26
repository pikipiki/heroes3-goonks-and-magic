import { commanderRankDisplay } from './commander-rank-display.mjs'
import { plainGameText } from './game-text.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import {
  chipMarkup,
  commanderSkillArt,
  createAccordion,
  escapeUI,
  ratingMarkup,
  renderMarkup,
  setClickHandler,
} from './ui/material-components.mjs'
if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./commander-tree.css', import.meta.url).href
  document.head.append(link)
}
const englishNames = ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic']
const frenchNames = ['Attaque', 'Défense', 'Vie', 'Dégâts', 'Vitesse', 'Magie']
const localized = (english, french) =>
  getLanguage() === 'fr' ? french : english
const skillName = (skillId) =>
  (getLanguage() === 'fr' ? frenchNames : englishNames)[skillId]
const labelOf = ({ id: skillId, name }) => escapeUI(skillName(skillId) ?? name)
const iconMarkup = (skillId) =>
  `<img class="tree-skill-icon" src="${escapeUI(commanderSkillArt(skillId))}" width="20" height="20" alt="">`
const findSkill = ({ skills }, skillId) =>
  skills.find((skill) => skill.id === skillId)
const rankOf = (tree, skillId) => findSkill(tree, skillId)?.rank ?? 0
export function commanderAbilityState(ability, tree) {
  if (ability.learned) return 'learned'
  const ready = ability.requires.every(
    (skillId) => rankOf(tree, skillId) >= tree.masterRank,
  )
  return ready ? 'ready' : 'locked'
}
function rankMarkup(skill, max) {
  const value = commanderRankDisplay(skill?.rank, max)
  const name = (skill && skillName(skill.id)) || ''
  return ratingMarkup({ value, max, label: `${name} : ${value}/${max}` })
}
function toolbarMarkup(tree, filter) {
  const { skills, abilities } = tree
  const learned = abilities.filter((ability) => ability.learned).length
  const options = skills.map(
    (skill) =>
      `<option value="${skill.id}" data-icon="${escapeUI(commanderSkillArt(skill.id))}" ${filter === skill.id ? 'selected' : ''}>${labelOf(skill)}</option>`,
  )
  const count = `${learned}/${abilities.length}`
  return `<div class="tree-toolbar"><label class="tree-filter"><span>${escapeUI(localized('Abilities', 'Capacités'))}</span><select data-tree-filter aria-label="${escapeUI(localized('Filter abilities', 'Filtrer les capacités'))}"><option value="all" ${filter === null ? 'selected' : ''}>${escapeUI(localized('All abilities', 'Toutes les capacités'))}</option>${options.join('')}</select></label><small class="tree-summary">${escapeUI(localized(`${count} learned`, `${count} acquises`))}</small></div><p class="tree-intro">${escapeUI(localized('Two Master skills unlock their shared ability.', 'Deux compétences Maître débloquent leur capacité commune.'))}</p>`
}
function choiceMarkup(choiceId, chosen, label) {
  return `<button type="button" data-tree-choose="${choiceId}" aria-pressed="${chosen}">${escapeUI(label)}</button>`
}
function skillMarkup(skill, tree) {
  const { maxRank, selectedSkill } = tree
  const chosen = selectedSkill === skill.id
  const action = skill.selectable
    ? choiceMarkup(
        skill.id,
        chosen,
        chosen
          ? localized('Selected', 'Sélectionnée')
          : localized('Improve', 'Améliorer'),
      )
    : `<small>${skill.rank}/${maxRank}</small>`
  return `<div class="tree-mastery-row" data-tree-skill="${skill.id}">${iconMarkup(skill.id)}<span class="tree-rank-copy"><span>${labelOf(skill)}</span>${rankMarkup(skill, maxRank)}</span>${action}</div>`
}
function masteryMarkup(tree) {
  const { skills, masterRank } = tree
  const mastered = skills.filter((skill) => skill.rank >= masterRank).length
  const count = `${mastered}/${skills.length}`
  const summary = localized(
    `${count} Master skills`,
    `${count} compétences Maître`,
  )
  const rows = skills.map((skill) => skillMarkup(skill, tree)).join('')
  return `<summary>${escapeUI(summary)}</summary><div class="tree-mastery-rows">${rows}</div>`
}
function statusLabel(ability, state) {
  if (ability.learned) return localized('Learned', 'Acquise')
  if (ability.selectable) return localized('Available', 'Disponible')
  return state === 'ready'
    ? localized('Unlocked', 'Débloquée')
    : localized('Locked', 'Verrouillée')
}
function abilityTexts({ name, description, requires }) {
  const [first, ...others] = plainGameText(description || '')
    .split('\n')
    .filter(Boolean)
  const lines = first === undefined ? [] : [first, ...others]
  if (name) return { title: name, effect: lines.join('\n') }
  return first !== undefined && others.length
    ? { title: first, effect: others.join('\n') }
    : {
        title: requires.map((skillId) => skillName(skillId)).join(' + '),
        effect: lines.join('\n'),
      }
}
function prerequisiteMarkup(skillId, tree) {
  const { masterRank } = tree
  const met = rankOf(tree, skillId) >= masterRank
  return `<div class="tree-prerequisite" data-met="${met}">${iconMarkup(skillId)}<span class="tree-rank-copy"><span>${escapeUI(skillName(skillId))}</span>${rankMarkup(findSkill(tree, skillId), masterRank)}</span></div>`
}
function abilityMarkup(ability, tree) {
  const { requires, selectable, learned } = ability
  const { title, effect } = abilityTexts(ability)
  const chosen = tree.selectedSkill === ability.id
  const label = statusLabel(ability, commanderAbilityState(ability, tree))
  const prerequisites = requires
    .map((skillId) => prerequisiteMarkup(skillId, tree))
    .join('')
  const action =
    selectable && !learned
      ? choiceMarkup(
          ability.id,
          chosen,
          chosen
            ? localized(
                'Selected — confirm below',
                'Sélectionnée — confirme ci-dessous',
              )
            : localized('Choose this ability', 'Choisir cette capacité'),
        )
      : ''
  return `<summary><span class="tree-ability-heading"><span class="tree-combination">${requires.map(iconMarkup).join('')}</span><span class="tree-ability-title">${escapeUI(title)}</span>${chipMarkup({ label })}</span></summary><p class="tree-effect">${escapeUI(effect)}</p><div class="tree-prerequisites" aria-label="${escapeUI(localized('Master ranks required', 'Rangs Maître requis'))}">${prerequisites}</div>${action}`
}
function priorityOf(ability, tree) {
  if (ability.selectable) return 0
  if (commanderAbilityState(ability, tree) === 'ready') return 1
  return ability.learned ? 2 : 3
}
const missingRanks = ({ requires }, tree) =>
  requires.reduce(
    (total, skillId) =>
      total + Math.max(0, tree.masterRank - rankOf(tree, skillId)),
    0,
  )
const orderedAbilities = (tree, filter) =>
  tree.abilities
    .filter(({ requires }) => filter === null || requires.includes(filter))
    .sort(
      (left, right) =>
        priorityOf(left, tree) - priorityOf(right, tree) ||
        missingRanks(left, tree) - missingRanks(right, tree) ||
        left.id - right.id,
    )
function closeOthers(list, opened) {
  if (!opened.open) return
  for (const other of list.querySelectorAll('[data-tree-ability]'))
    if (other !== opened) other.open = false
}
function createTree(tree, filter) {
  const root = document.createElement('section')
  root.className = 'commander-tree'
  root.setAttribute(
    'aria-label',
    localized(
      'Commander specialization tree',
      'Arbre de spécialisation du commandant',
    ),
  )
  renderMarkup(root, toolbarMarkup(tree, filter))
  return root
}
function createAbilityList(root) {
  const list = document.createElement('div')
  list.className = 'tree-abilities'
  root.append(list)
  return list
}
export function renderCommanderTree(
  tree,
  _choices,
  {
    filter = null,
    expanded = null,
    masteryOpen = false,
    onFilter = () => undefined,
    onSelect = () => undefined,
  } = {},
) {
  const root = createTree(tree, filter)
  const field = required(
    root.querySelector('[data-tree-filter]'),
    'commander filter',
  )
  field.addEventListener('change', () =>
    onFilter(field.value === 'all' ? null : Number(field.value)),
  )
  const bindChoice = (button) =>
    setClickHandler(button, () =>
      onSelect(Number(button.dataset['treeChoose'])),
    )
  const mastery = createAccordion({
    parent: root,
    className: 'tree-mastery',
    open: masteryOpen,
    markup: masteryMarkup(tree),
  })
  mastery.querySelectorAll('[data-tree-choose]').forEach(bindChoice)
  const list = createAbilityList(root)
  for (const ability of orderedAbilities(tree, filter)) {
    const accordion = createAccordion({
      parent: list,
      className: 'tree-ability',
      open: expanded
        ? expanded.includes(ability.id)
        : tree.selectedSkill === ability.id,
      markup: abilityMarkup(ability, tree),
    })
    accordion.dataset['treeAbility'] = String(ability.id)
    accordion.dataset['status'] = commanderAbilityState(ability, tree)
    accordion.addEventListener('toggle', () => closeOthers(list, accordion))
    accordion.querySelectorAll('[data-tree-choose]').forEach(bindChoice)
  }
  return root
}
