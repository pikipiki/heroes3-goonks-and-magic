interface GzipMember {
  bytes: Buffer
  sha256: string
}
interface LegacyScenario {
  physicalIndex: number
  map: string
  requires: number[]
}
interface LegacyCampaign {
  header: { maskBytes: number; scenarios: LegacyScenario[] }
  maps: (LegacyScenario & GzipMember)[]
  sha256: string
  headerSha256: string
}
export function readGzipMembers(
  input: Buffer,
): [GzipMember, GzipMember, ...GzipMember[]]
export function decodeLegacyCampaign(input: Buffer): LegacyCampaign
export function readLegacyCampaign(file: string): LegacyCampaign
export function extractLegacySources(mapBytes: Buffer): { text: string }[]
export function mapLegacyPrerequisites(
  legacy: LegacyCampaign,
  convertedHeader: { scenarios: { map: string }[] },
): (LegacyScenario & { index: number })[]
