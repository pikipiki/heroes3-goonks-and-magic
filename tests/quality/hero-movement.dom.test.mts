import { describe, expect, it } from 'vitest'
import {
  heroManaText,
  heroMovementNode,
  movementBand,
} from '../../web/hero-movement.mjs'

describe('heroManaText and movementBand', () => {
  it('formats mana text in EN and FR and classifies movement bands', () => {
    expect(heroManaText(undefined, 20)).toBe('')
    expect(heroManaText(-5, undefined)).toBe('Mana 0')
    expect(heroManaText(12.9, 30.2, 'fr')).toBe('Magie 12/30')
    expect(heroManaText(8, -2, 'en')).toBe('Mana 8/0')

    expect(movementBand({ movement: 0 })).toBe('empty')
    expect(movementBand({ movement: 'bad' })).toBe('empty')
    expect(movementBand({ movement: 1000 })).toBe('high')
    expect(movementBand({ movement: 500 })).toBe('medium')
    expect(movementBand({ movement: 200 })).toBe('low')
    expect(movementBand({ movement: 600, movementLimit: 1000 })).toBe('high')
    expect(movementBand({ movement: 250, movementLimit: 1000 })).toBe('medium')
    expect(movementBand({ movement: 100, movementLimit: 1000 })).toBe('low')
  })
})

describe('heroMovementNode', () => {
  it('renders empty, fallback solo, full multi-hero, and compact summaries in EN and FR', () => {
    expect(heroMovementNode({})).toBeNull()

    const soloNode = heroMovementNode(
      {
        heroName: 'Sandro <Necro>',
        movement: 0,
        heroMana: 10,
        heroManaLimit: 20,
        heroHasSpellbook: false,
        turn: true,
      },
      'fr',
    )

    if (soloNode === null) {
      throw new Error('Missing hero movement node')
    }

    const soloFallback = soloNode.outerHTML

    expect(soloFallback).toContain('data-hero-solo="true"')
    expect(soloFallback).toContain('Sandro &lt;Necro&gt;')
    expect(soloFallback).toContain('is-active is-exhausted')
    expect(soloFallback).toContain('Sans grimoire')
    expect(soloFallback).toContain('disabled')

    const restedNode = heroMovementNode({
      turn: true,
      heroes: [
        { index: 3, name: 'Gem', movement: 1500 },
        { name: 'Solmyr', movement: 1500 },
      ],
    })

    if (restedNode === null) {
      throw new Error('Missing hero movement node')
    }

    const rested = restedNode.outerHTML

    expect(rested).toContain('data-hero-row="3" data-movement-band="high"')
    expect(rested).toContain('data-hero-row="1" data-movement-band="high"')

    const fullMultiNode = heroMovementNode(
      {
        turn: true,
        heroId: 2,
        heroes: [
          {
            id: 1,
            index: 4,
            name: null,
            movement: undefined,
            mana: undefined,
            hasSpellbook: true,
          },
          {
            id: 2,
            name: 'Crag & "Hack"',
            movement: 1200,
            mana: undefined,
            hasSpellbook: false,
          },
          {
            id: 3,
            name: 'Solmyr',
            movement: 500,
            mana: 40,
            manaLimit: 80,
            hasSpellbook: true,
          },
        ],
      },
      'en',
    )

    if (fullMultiNode === null) {
      throw new Error('Missing hero movement node')
    }

    const fullMulti = fullMultiNode.outerHTML

    expect(fullMulti).toContain('data-hero-solo="false"')
    expect(fullMulti).toContain('data-hero-index="4"')
    expect(fullMulti).toContain('— MP')
    expect(fullMulti).toContain('Crag &amp; "Hack"')
    expect(fullMulti).toContain('No spellbook')
    expect(fullMulti).toContain('Mana 40/80')
  })
})
