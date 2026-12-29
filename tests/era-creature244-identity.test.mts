import test from 'node:test'
import assert from 'node:assert/strict'
import { source244NativeIdentity } from '../scripts/era-bridge/objects/creature244-identity.mjs'
type Fixture = {
  erm: string
  constants: string
  roster: string[]
  upgrades: string[]
  definition: {
    graphics: {
      animation: string
      map: string
      iconSmall: string
      iconLarge: string
    }
  }
}
const fixture = (): Fixture => ({
  erm: '!!UN:T7/4/2/(MON_CATOBLEPAS);\n!!MA:U103/244;',
  constants: '!#DC(MON_CATOBLEPAS) = 244;',
  roster: ['gorgon', 'mightyGorgon', 'tumCatopleba'],
  upgrades: ['tumCatopleba'],
  definition: {
    graphics: {
      animation: 'creatures/fortress/battle/CR244',
      map: 'creatures/fortress/map/AVWCR244',
      iconSmall: 'creatures/fortress/iconsSmall/CPrS244X',
      iconLarge: 'creatures/fortress/iconsBig/CPrL244X',
    },
  },
})
test('named source244 binds existing nativekey without claiming wholeactor parity', (): void => {
  const r = source244NativeIdentity(fixture())
  assert.equal(r.native, 'third-upgrades:tumCatopleba')
  assert.equal(r.wholeActorPortComplete, false)
})
test('same displayname cannot substitute a different roster/constant/resource identity', (): void => {
  for (const mutate of [
    (x: Fixture): string => (x.constants = '!#DC(MON_CATOBLEPAS) = 243;'),
    (x: Fixture): string => (x.roster[2] = 'otherCatoblepas'),
    (x: Fixture): string =>
      (x.definition.graphics.animation = 'creatures/fortress/battle/CR243'),
    (x: Fixture): string => (x.erm += '\n!!UN:T7/4/2/(MON_CATOBLEPAS);'),
  ]) {
    const f = fixture()
    mutate(f)
    assert.throws(() => source244NativeIdentity(f))
  }
})
