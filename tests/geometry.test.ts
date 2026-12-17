import { describe, expect, it } from 'vitest'
import {
  CHARACTER_PART_DEFINITIONS,
  CHARACTER_PART_IDS,
  UV_INSET_PIXELS,
  createBoxWithUV,
  createCharacterBoxes,
  getPartSize,
  getPartTargetPosition,
  getPartTargetPositions,
} from '../src/lib/geometry'

describe('character part definitions', () => {
  it('maps limbs to the vanilla left/right UV regions', () => {
    const byId = Object.fromEntries(
      CHARACTER_PART_DEFINITIONS.map((part) => [part.id, part]),
    )

    expect(byId.rightArm?.innerUV).toEqual([40, 16])
    expect(byId.leftArm?.innerUV).toEqual([32, 48])
    expect(byId.rightLeg?.innerUV).toEqual([0, 16])
    expect(byId.leftLeg?.innerUV).toEqual([16, 48])
  })

  it('places the player right arm and leg on negative X (viewer left)', () => {
    const classic = getPartTargetPositions({ characterExpanded: false, slim: false })

    expect(classic.rightArm).toEqual([-6, 0, 0])
    expect(classic.leftArm).toEqual([6, 0, 0])
    expect(classic.rightLeg).toEqual([-2, -12, 0])
    expect(classic.leftLeg).toEqual([2, -12, 0])

    const slim = getPartTargetPositions({ characterExpanded: false, slim: true })
    expect(slim.rightArm).toEqual([-5.5, 0, 0])
    expect(slim.leftArm).toEqual([5.5, 0, 0])
  })

  it('moves the character parts to the expanded pose', () => {
    expect(getPartTargetPosition('head', { characterExpanded: true, slim: false })).toEqual([
      0, 12.5, 0,
    ])
    expect(
      getPartTargetPosition('rightArm', { characterExpanded: true, slim: false }),
    ).toEqual([-9, 0, 0])
    expect(
      getPartTargetPosition('leftArm', { characterExpanded: true, slim: false }),
    ).toEqual([9, 0, 0])
    expect(
      getPartTargetPosition('rightLeg', { characterExpanded: true, slim: false }),
    ).toEqual([-2, -15, 0])
    expect(
      getPartTargetPosition('leftLeg', { characterExpanded: true, slim: false }),
    ).toEqual([2, -15, 0])
  })

  it('uses 3-pixel wide arms only in slim mode', () => {
    const rightArm = CHARACTER_PART_DEFINITIONS.find((part) => part.id === 'rightArm')!
    const body = CHARACTER_PART_DEFINITIONS.find((part) => part.id === 'body')!

    expect(getPartSize(rightArm, false)).toEqual([4, 12, 4])
    expect(getPartSize(rightArm, true)).toEqual([3, 12, 4])
    expect(getPartSize(body, true)).toEqual([8, 12, 4])
    expect(CHARACTER_PART_IDS).toHaveLength(6)
  })
})

describe('createBoxWithUV', () => {
  it('maps the head side faces to the expected skin regions', () => {
    const geometry = createBoxWithUV(8, 8, 8, 0, 0, 64, 64)
    const uv = geometry.attributes.uv

    expect(uv?.count).toBe(24)

    // +X face (viewer right) samples the u + width + depth region, inset by
    // a small amount so face-edge pixels cannot sample the neighbouring island.
    expect(uv.getX(0)).toBeCloseTo((16 + UV_INSET_PIXELS) / 64)
    expect(uv.getY(0)).toBeCloseTo(1 - (8 + UV_INSET_PIXELS) / 64)
    expect(uv.getX(1)).toBeCloseTo((24 - UV_INSET_PIXELS) / 64)
    expect(uv.getY(1)).toBeCloseTo(1 - (8 + UV_INSET_PIXELS) / 64)
    expect(uv.getX(2)).toBeCloseTo((16 + UV_INSET_PIXELS) / 64)
    expect(uv.getY(2)).toBeCloseTo(1 - (16 - UV_INSET_PIXELS) / 64)
    expect(uv.getX(3)).toBeCloseTo((24 - UV_INSET_PIXELS) / 64)
    expect(uv.getY(3)).toBeCloseTo(1 - (16 - UV_INSET_PIXELS) / 64)

    // -X face samples the u region.
    expect(uv.getX(4)).toBeCloseTo(UV_INSET_PIXELS / 64)
    expect(uv.getY(4)).toBeCloseTo(1 - (8 + UV_INSET_PIXELS) / 64)
    expect(uv.getX(5)).toBeCloseTo((8 - UV_INSET_PIXELS) / 64)
    expect(uv.getY(5)).toBeCloseTo(1 - (8 + UV_INSET_PIXELS) / 64)
    expect(uv.getX(6)).toBeCloseTo(UV_INSET_PIXELS / 64)
    expect(uv.getY(6)).toBeCloseTo(1 - (16 - UV_INSET_PIXELS) / 64)
    expect(uv.getX(7)).toBeCloseTo((8 - UV_INSET_PIXELS) / 64)
    expect(uv.getY(7)).toBeCloseTo(1 - (16 - UV_INSET_PIXELS) / 64)

    geometry.dispose()
  })

  it('keeps UVs inside their atlas island to avoid transparent-edge bleed', () => {
    const rightLegTransparentRegion = createBoxWithUV(4, 12, 4, 0, 16, 64, 64)
    const uv = rightLegTransparentRegion.attributes.uv!

    for (let index = 0; index < uv.count; index += 1) {
      const u = uv.getX(index) * 64
      const vTopDown = (1 - uv.getY(index)) * 64
      expect(u).toBeGreaterThan(0)
      expect(u).toBeLessThan(16)
      expect(vTopDown).toBeGreaterThan(16)
      expect(vTopDown).toBeLessThan(32)
    }

    rightLegTransparentRegion.dispose()
  })

  it('expands geometry dimensions without changing UVs for outer layers', () => {
    const inner = createBoxWithUV(8, 12, 4, 16, 16, 64, 64, 0)
    const outer = createBoxWithUV(8, 12, 4, 16, 16, 64, 64, 0.5)

    expect(inner.parameters.width).toBe(8)
    expect(inner.parameters.height).toBe(12)
    expect(inner.parameters.depth).toBe(4)

    expect(outer.parameters.width).toBe(8.5)
    expect(outer.parameters.height).toBe(12.5)
    expect(outer.parameters.depth).toBe(4.5)

    expect(Array.from(outer.attributes.uv?.array ?? [])).toEqual(
      Array.from(inner.attributes.uv?.array ?? []),
    )

    inner.dispose()
    outer.dispose()
  })
})

describe('createCharacterBoxes', () => {
  it('creates 12 boxes (inner and outer for every part)', () => {
    const boxes = createCharacterBoxes({ slim: false, outerLayerDepth: 0.5 })
    expect(boxes).toHaveLength(12)
    expect(boxes.filter((box) => box.layer === 'inner')).toHaveLength(6)
    expect(boxes.filter((box) => box.layer === 'outer')).toHaveLength(6)

    const headOuter = boxes.find((box) => box.key === 'head-outer')!
    expect(headOuter.geometry.parameters.width).toBe(8.5)

    for (const box of boxes) box.geometry.dispose()
  })

  it('uses slim arm geometry when slim is enabled', () => {
    const boxes = createCharacterBoxes({ slim: true, outerLayerDepth: 0 })
    const rightArmInner = boxes.find((box) => box.key === 'rightArm-inner')!
    const leftArmOuter = boxes.find((box) => box.key === 'leftArm-outer')!

    expect(rightArmInner.geometry.parameters.width).toBe(3)
    expect(leftArmOuter.geometry.parameters.width).toBe(3)

    for (const box of boxes) box.geometry.dispose()
  })
})
