import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { categories, isGrail } from './town-building-model.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
const CATEGORY_LABELS = {
  Magie: 'buildingList.categoryMagic',
  Défenses: 'buildingList.categoryDefenses',
  Économie: 'buildingList.categoryEconomy',
  Recrutement: 'buildingList.categoryRecruitment',
  Spéciaux: 'buildingList.categorySpecial',
}
function buildingCategories() {
  const language = getLanguage()
  const allLabel = readMessage('buildingList.categoryAll', language)
  const choices = categories.map((value) => {
    const message = required(CATEGORY_LABELS[value], value)
    const label = readMessage(message, language)
    return { value, label }
  })
  return [{ value: '', label: allLabel }, ...choices]
}
export function buildingListFrame(view, buildings) {
  const language = getLanguage()
  const builtCount = buildings.filter(({ built }) => built).length
  const toBuildLabel = readMessage('buildingList.toBuild', language)
  const builtLabel = readMessage('buildingList.built', language)
  const tabs = [
    {
      status: 'unbuilt',
      label: toBuildLabel,
      count: buildings.length - builtCount,
    },
    { status: 'built', label: builtLabel, count: builtCount },
  ]
  const selected = view.tab === 'built' ? 'built' : 'unbuilt'
  const { filter: category } = view
  const statusLabel = readMessage('buildingList.status', language)
  const categoryLabel = readMessage('buildingList.category', language)
  const grailLabel = buildings.some(isGrail)
    ? readMessage('buildingList.grail', language)
    : null
  const categories = buildingCategories()
  return {
    statusLabel,
    selected,
    tabs,
    categoryLabel,
    category,
    categories,
    grailLabel,
  }
}
