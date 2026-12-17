import { describe, expect, it } from 'vitest'
import { DEFAULT_CHARACTER_OPTIONS, resolveCharacterOptions } from '../src/lib/options'

describe('resolveCharacterOptions', () => {
  it('returns the documented defaults', () => {
    expect(DEFAULT_CHARACTER_OPTIONS).toEqual({
      characterExpanded: false,
      slim: false,
      mode: 'normal',
      transitionDuration: 500,
      outerLayerDepth: 0.5,
      allowZoom: true,
      allowPan: false,
      allowRotate: true,
      cameraPos: [0, 0, 50],
      orbitDampingFactor: 0.05,
      autoSpin: true,
      spinSpeed: 0.5,
    })
  })

  it('returns a fresh cameraPos tuple and does not mutate defaults', () => {
    const first = resolveCharacterOptions()
    const second = resolveCharacterOptions()

    expect(first).toEqual(DEFAULT_CHARACTER_OPTIONS)
    expect(first).not.toBe(second)
    expect(first.cameraPos).not.toBe(second.cameraPos)
    expect(first.cameraPos).not.toBe(DEFAULT_CHARACTER_OPTIONS.cameraPos)

    first.cameraPos[0] = 123
    expect(second.cameraPos[0]).toBe(0)
    expect(DEFAULT_CHARACTER_OPTIONS.cameraPos[0]).toBe(0)
  })

  it('keeps valid user options', () => {
    const options = resolveCharacterOptions({
      characterExpanded: true,
      slim: true,
      mode: 'wireframe',
      transitionDuration: 900,
      outerLayerDepth: 1.25,
      allowZoom: false,
      allowPan: true,
      allowRotate: false,
      cameraPos: [10, -5, 30],
      orbitDampingFactor: 0.2,
      autoSpin: false,
      spinSpeed: -0.75,
    })

    expect(options).toEqual({
      characterExpanded: true,
      slim: true,
      mode: 'wireframe',
      transitionDuration: 900,
      outerLayerDepth: 1.25,
      allowZoom: false,
      allowPan: true,
      allowRotate: false,
      cameraPos: [10, -5, 30],
      orbitDampingFactor: 0.2,
      autoSpin: false,
      spinSpeed: -0.75,
    })
  })

  it('coerces numeric strings and clamps out-of-range values', () => {
    const options = resolveCharacterOptions({
      transitionDuration: '-20' as unknown as number,
      outerLayerDepth: '99' as unknown as number,
      orbitDampingFactor: 2,
      spinSpeed: '1.5' as unknown as number,
    })

    expect(options.transitionDuration).toBe(0)
    expect(options.outerLayerDepth).toBe(16)
    expect(options.orbitDampingFactor).toBe(1)
    expect(options.spinSpeed).toBe(1.5)

    expect(resolveCharacterOptions({ outerLayerDepth: -4 }).outerLayerDepth).toBe(0)
    expect(resolveCharacterOptions({ orbitDampingFactor: -1 }).orbitDampingFactor).toBe(0)
  })

  it('falls back to defaults for invalid runtime values', () => {
    const options = resolveCharacterOptions({
      slim: 'yes' as unknown as boolean,
      mode: 'shaded' as never,
      transitionDuration: Number.NaN,
      outerLayerDepth: Number.POSITIVE_INFINITY,
      cameraPos: [1, 'nope', 3] as never,
      spinSpeed: null as never,
    })

    expect(options.slim).toBe(false)
    expect(options.mode).toBe('normal')
    expect(options.transitionDuration).toBe(500)
    expect(options.outerLayerDepth).toBe(0.5)
    expect(options.cameraPos).toEqual([0, 0, 50])
    expect(options.spinSpeed).toBe(0.5)
  })
})
