const SKILL_PRIORITY = `const skill =
        desired >= 0
          ? desired
          : preferred >= 0
            ? preferred
            : (dialog?.choices?.findIndex((choice) => choice.selectable) ?? -1)`
const SELECT_SKILL = `let skill = desired
if (skill < 0) {
  skill = preferred
}

if (skill < 0) {
  skill = dialog?.choices?.findIndex((choice) => choice.selectable) ?? -1
}`
const PROFILES = 'for (const [profile, priority, expected] of ['
const MASTERY_LOOP = 'for (const [profile, priority, expected] of profiles) {'

const MAP_STATE = 'const overview = globalThis.goonkMobileState?.mapOverview'
const CHECK_MAP =
  "if (overview === undefined || overview === null) { throw new Error('Missing map') }"
const MAP_READ = [MAP_STATE, CHECK_MAP, ''].join('\n')

export function progressionOrders(
  ordered: string,
  confirmation: string,
  confirmed: string,
): string {
  const confirm = confirmation.replaceAll('\n', '\n    ')
  const start = ordered.indexOf('const desired =')
  const stop = ordered.indexOf('if (skill >= 0)')
  const priorities = ordered.slice(start, stop)
  const choose = [
    'function chooseClassSkill(dialog, skillPriority) {',
    priorities.replace(SKILL_PRIORITY, SELECT_SKILL),
    'return skill',
    '}',
    'async function promoteThroughBattle',
  ].join('\n')

  return ordered
    .replace(confirm, confirmed)
    .replace(
      priorities,
      'const skill = chooseClassSkill(dialog, skillPriority)\n',
    )
    .replace('async function promoteThroughBattle', choose)
    .replace(PROFILES, 'const profiles = [')
    .replace(
      ']) {\n    await boot({',
      ']\n' + MASTERY_LOOP + '\n    await boot({',
    )
    .replace(
      'const map = goonkMobileState.mapOverview',
      MAP_READ + 'const map = overview',
    )
    .replace(
      'const { view } = goonkMobileState.mapOverview',
      MAP_READ + 'const { view } = overview',
    )
}
