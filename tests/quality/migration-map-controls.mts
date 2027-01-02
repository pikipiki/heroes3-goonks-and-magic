import { createHash } from 'node:crypto'

const ASSOCIATIVE = 'tests/era-modern-associative.test.mts'
const LEVELS = 'compiled.initializers.map(c=>c.operations[0].args[1].number)'
const MAP_CONTROLS = new Map([
  [
    ASSOCIATIVE,
    {
      digest:
        '6fd44345105f9f455fa6b09cb1c62d61ea4c26ba9601c9eac998fc8abb8d8b10',
      start: 17,
      count: 4,
      call: 'checkServiceProgram()',
      loop: undefined,
    },
  ],
  [
    'tests/era-town-banners.test.mts',
    {
      digest:
        'b79dff1147d9df7028bb5db1d3f2293866204fb763dd3026c46cbc62eea8d5a8',
      start: 21,
      count: 7,
      call: 'checkBannerControls(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-mithril-replacement.test.mts',
    {
      digest:
        'eaef43cb8d81975ed2df587044e2670c4c9f526b9b5bf1273ac4dfc232cce2bd',
      start: 22,
      count: 10,
      call: 'checkReplacement(p, verifyReport)',
      loop: undefined,
    },
  ],
  [
    'tests/era-mithril-weekly.test.mts',
    {
      digest:
        '4688ecc67bbbaa21b662850c526c3e15c901f83edd1bc27420f82f39caaa1bf4',
      start: 25,
      count: 9,
      call: 'checkWeekly(d)',
      loop: 34,
    },
  ],
  [
    'tests/era-mithril-site-tiles.test.mts',
    {
      digest:
        '598542e244f6006614f956bfe40b278169d25ea5c3902133017aa1ed72168dea',
      start: 24,
      count: 8,
      call: 'checkSiteRewards(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-mithril-dwelling-levels.test.mts',
    {
      digest:
        'a255a9091de2ff695b4d4d82e56ef9626c208860133d62d96c2032e9f7d23e8b',
      start: 29,
      count: 6,
      call: 'checkDwellingLevels(proof)',
      loop: undefined,
    },
  ],
  [
    'tests/era-mithril-live-levels.test.mts',
    {
      digest:
        '5116f7031c1fbc4dd9029bf515c866927721bd54e824c409c2cc3f3602073f76',
      start: 30,
      count: 6,
      call: 'checkLiveLevels(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-grounded-fliers.test.mts',
    {
      digest:
        '293fbca27d60f4d2a0f1e47ed8b6f2b763b1c6a43ca19b5b4cbae9e2f7960a7d',
      start: 36,
      count: 9,
      call: 'checkFlightControls(proof)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-level-artifacts.test.mts',
    {
      digest:
        '2f3eb077272908170cf1138f5e6592236d4db7ff3aafd0cc58ab947b7ba4c0ab',
      start: 19,
      count: 5,
      call: 'checkLevelRewards(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-double-artifacts.test.mts',
    {
      digest:
        '5dacc89b8488829681509d0ae788f760a848eb9760ca41360490aa00e2841ae2',
      start: 29,
      count: 9,
      call: 'checkPickupScenarios(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-darkness.test.mts',
    {
      digest:
        '9d976484e0015d06d08b5e2c3d65a3c2c3c7983d7dfc25537f8be68855bb1073',
      start: 18,
      count: 2,
      call: 'checkDarknessControls(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-no-shooting.test.mts',
    {
      digest:
        '2f33b7fa1c4a8ccaba32ad82c09b05c2d1aba1345464541653b34ee2fe0ab80f',
      start: 19,
      count: 3,
      call: 'checkShootingControls(p)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-grails-native.test.mts',
    {
      digest:
        'f95c3fb87a86dd55a695c811c72575011a22ef67992c734075c51d97c5662852',
      start: 17,
      count: 14,
      call: 'checkGrailReports(proof, sha)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-inverted-speeds.test.mts',
    {
      digest:
        '640e1e96e4c173fd6429e9b7973dba387db3e75e72e14448e63697dbc341d220',
      start: 42,
      count: 7,
      call: 'checkSpeedControls(proof)',
      loop: undefined,
    },
  ],
  [
    'tests/era-map-extra-dwellings.test.mts',
    {
      digest:
        '7804186293758d6f548ac6871fae74f19bf5100b1b78c72289a53bdd537cfb85',
      start: 51,
      count: 7,
      call: 'checkSaveControls(proof)',
      loop: 45,
    },
  ],
  [
    'tests/era-map-fortless.test.mts',
    {
      digest:
        '726f455457c661d00fb75333a991651975098c8709fd3354b57dd284f448a792',
      start: 30,
      count: 6,
      call: 'checkFortControls(p)',
      loop: undefined,
    },
  ],
])
const INDEX_STEP = /(?:i\+\+|\+\+week)\)/u

const WEEKLY_COMPARISON =
  'assert.deepEqual(windmill.upgraded[week],windmill.baseline[week].map'
const WEEKLY_READS = [
  'const upgraded=windmill.upgraded[week];',
  'const baseline=windmill.baseline[week];',
  'assert.deepEqual(upgraded,baseline.map',
].join('\n')

export function mapLayout(
  source: string,
  target: string,
  candidate: string,
): string {
  const controls = MAP_CONTROLS.get(target)
  if (!controls || !candidate.includes(controls.call)) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== controls.digest) {
    return source
  }

  const { start, count, call, loop } = controls
  const lines = source.split('\n').map((line, index) => {
    if (index !== loop) {
      return line
    }

    const block = line.replace(INDEX_STEP, '$&{') + '}'

    return block.replace(WEEKLY_COMPARISON, WEEKLY_READS)
  })

  const body = lines.splice(start, count, call + ';')
  const parameter = call.replace(/^([^(]+)\([pd]\b/u, '$1(proof')
  const statements = body.map((line) => line.replaceAll(/\b[pd]\./gu, 'proof.'))
  lines.push('function ' + parameter + ' {', ...statements, '}')

  const layout = lines.join('\n')
  if (target !== ASSOCIATIVE) {
    return layout
  }

  return layout.replace(
    'assert.deepEqual(' + LEVELS + ',',
    'const levels=' + LEVELS + ';assert.deepEqual(levels,',
  )
}
