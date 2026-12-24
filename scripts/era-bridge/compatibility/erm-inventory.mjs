import { rawHash, scanTokens, sha256 } from './erm-tokens.mjs'
export { sha256 }
const caretText = /\^[^^]*\^/gs
const acceptedStatuses = ['partial', 'implemented-unverified', 'validated']
function display(value) {
  return Buffer.from(value, 'latin1').toString('utf8')
}
const opensSection = ({ kind }) => kind === '?' || kind === '$'
function listSections(tokens) {
  const triggers = tokens.filter(opensSection)
  const sections = []
  const [first] = triggers
  if (!first || tokens.some((token) => token.offset < first.offset)) {
    sections.push({
      line: 1,
      offset: 0,
      statement: '<initialization>',
      kind: 'initialization',
    })
  }
  for (const trigger of triggers) {
    sections.push({
      line: trigger.line,
      offset: trigger.offset,
      statement: trigger.statement,
      kind: trigger.kind === '$' ? 'post-trigger' : 'trigger',
    })
  }
  return sections
}
function collectCalls(commands) {
  const names = []
  for (const command of commands) {
    const masked = command.statement.replace(caretText, '<string>')
    for (const [, ...groups] of masked.matchAll(/!!FU\(([^)]+)\)/g))
      names.push(...groups)
  }
  return [...new Set(names)].sort()
}
function describeEvent(code, file, tokens, trigger, nextSection) {
  const endOffset = nextSection === undefined ? code.length : nextSection.offset
  const own = tokens.filter(
    (token) => token.offset >= trigger.offset && token.offset < endOffset,
  )
  const commands = own.filter((token) => !opensSection(token))
  const receivers = {}
  for (const command of commands) {
    const receiver =
      command.statement.slice(2).match(/^[A-Za-z]{2}/)?.[0] ?? '?'
    receivers[receiver] = (receivers[receiver] ?? 0) + 1
  }
  const blockText = own.map((token) => token.statement).join('\n')
  const maskedCode = own
    .map((token) => token.statement.replace(caretText, '<string>'))
    .join('\n')
  const calls = collectCalls(commands)
  const platformDependencies = []
  if (/!!UN[^;]*:C/.test(maskedCode))
    platformDependencies.push('windows-memory')
  if (/!!SN[^;]*:[EK]/.test(maskedCode)) {
    platformDependencies.push('native-call-or-memory-copy')
  }
  const endLine =
    nextSection === undefined ? code.split('\n').length : nextSection.line - 1
  return {
    id: `erm:${file}:${trigger.kind}:${trigger.line}`,
    source: {
      file,
      line: trigger.line,
      endLine,
      trigger: display(trigger.statement),
      triggerSha256: rawHash(trigger.statement),
      codeSha256: rawHash(blockText),
      blockSha256: rawHash(code.slice(trigger.offset, endOffset)),
    },
    kind: trigger.kind,
    commandCount: commands.length,
    receivers,
    calls,
    platformDependencies,
  }
}
export function inventoryErm(text, file) {
  const bytes = Buffer.isBuffer(text) ? text : Buffer.from(text)
  const code = bytes.toString('latin1')
  const scanned = scanTokens(code, file)
  const tokens = scanned.tokens
  const sections = listSections(tokens)
  const events = sections.map((section, index) =>
    describeEvent(code, file, tokens, section, sections[index + 1]),
  )
  const triggers = tokens.filter(opensSection)
  return {
    file,
    sha256: sha256(bytes),
    triggerCount: triggers.filter((token) => token.kind === '?').length,
    postTriggerCount: triggers.filter((token) => token.kind === '$').length,
    tokenCount: tokens.length,
    events,
    diagnostics: scanned.diagnostics,
  }
}
export function bindEvents(events, bindings, resolveFile) {
  const rows = events.map((event) => ({
    ...event,
    status: 'unassessed',
    bindings: [],
  }))
  for (const binding of bindings) {
    const row = rows.find(
      (entry) =>
        entry.source.file === binding.file &&
        entry.source.line === binding.line,
    )
    if (!row || row.source.codeSha256 !== binding.codeSha256) {
      throw Error(`Stale source binding: ${binding.id}`)
    }
    if (!acceptedStatuses.includes(binding.status)) {
      throw Error(`Invalid coverage status: ${binding.id}`)
    }
    if (!binding.scope || !binding.implementation?.length) {
      throw Error(`Missing implementation scope: ${binding.id}`)
    }
    const implementation = binding.implementation.map(resolveFile)
    const evidence = (binding.evidence ?? []).map(resolveFile)
    if (
      binding.status === 'validated' &&
      (!evidence.length || !binding.wholeEventReviewed)
    ) {
      throw Error(`Whole-event validation missing: ${binding.id}`)
    }
    row.bindings.push({ ...binding, implementation, evidence })
    if (binding.status === 'validated' || row.status === 'unassessed') {
      row.status = binding.status
    }
  }
  return rows
}
