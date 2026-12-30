import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gzipSync, gunzipSync } from 'node:zlib'

import type { WarehouseSite } from './wog-four-lots-warehouse-h3m.types.mts'

export const warehouseH3mTitle = 'Native WoG warehouses'
export const warehouseH3mFile = '002-WoG-Warehouses.h3m'
export const warehouseH3mSites: readonly WarehouseSite[] = [
  {
    x: 13,
    y: 26,
    sourceSubtype: 0,
    def: 'avwrhswd.def',
    resource: 'wood',
    count: 10,
  },
  {
    x: 12,
    y: 27,
    sourceSubtype: 7,
    def: 'avwrhsmt.def',
    resource: 'mithril',
    count: 6,
  },
]

function uint32(value: number): Buffer {
  const buffer = Buffer.alloc(4)
  buffer.writeUInt32LE(value)
  return buffer
}

function warehouseTemplate({ def, sourceSubtype }: WarehouseSite): Buffer {
  const name = Buffer.from(def)
  const data = Buffer.alloc(42)
  data.fill(255, 0, 6)
  data[5] = 0x7f
  data[11] = 0x80
  data.writeUInt16LE(0x1ff, 12)
  data.writeUInt16LE(0x1ff, 14)
  data.writeUInt32LE(142, 16)
  data.writeUInt32LE(sourceSubtype, 20)
  return Buffer.concat([uint32(name.length), name, data])
}

function warehouseInstance(site: WarehouseSite, index: number): Buffer {
  return Buffer.concat([
    Buffer.from([site.x, site.y, 0]),
    uint32(index),
    Buffer.alloc(5),
  ])
}

export function warehouseH3mFixture(): Buffer {
  const source = gunzipSync(
    readFileSync('mod/wake-of-gods/Mods/maps/content/maps/Cave of Gerfrex.h3m'),
  )
  const titleOffset = 10
  const templateOffset = 20295
  const objectsOffset = 42089
  const heroSkillsOffset = 62520
  const oldTitleLength = source.readUInt32LE(titleOffset)
  const oldTitleEnd = titleOffset + 4 + oldTitleLength
  const templateCount = source.readUInt32LE(templateOffset)
  const objectCount = source.readUInt32LE(objectsOffset)
  assert.equal(source.readUInt32LE(0), 0x33)
  assert.equal(
    source.toString('utf8', titleOffset + 4, oldTitleEnd),
    'Cave of Gerfrex v1.4',
  )
  assert.equal(templateCount, 377)
  assert.equal(objectCount, 933)
  assert.deepEqual(
    [...source.subarray(heroSkillsOffset, heroSkillsOffset + 12)],
    [4, 0, 0, 0, 1, 1, 2, 1, 7, 1, 22, 1],
  )
  const title = Buffer.from(warehouseH3mTitle)
  const sites = warehouseH3mSites
  return gzipSync(
    Buffer.concat([
      source.subarray(0, titleOffset),
      uint32(title.length),
      title,
      source.subarray(oldTitleEnd, templateOffset),
      uint32(templateCount + sites.length),
      source.subarray(templateOffset + 4, objectsOffset),
      ...sites.map(warehouseTemplate),
      uint32(objectCount + sites.length),
      ...sites.map((site, index) =>
        warehouseInstance(site, templateCount + index),
      ),
      source.subarray(objectsOffset + 4, heroSkillsOffset),
      uint32(5),
      source.subarray(heroSkillsOffset + 4, heroSkillsOffset + 12),
      Buffer.from([25, 3]),
      source.subarray(heroSkillsOffset + 12),
    ]),
  )
}
