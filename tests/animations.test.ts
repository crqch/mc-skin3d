import { describe, expect, it } from 'vitest'
import {
  ANIMATION_DURATIONS,
  blendPose,
  createPose,
  dampPose,
  getActionBlendWeight,
  getPoseRotation,
  resetPose,
  writeIdlePose,
  writeJumpPose,
  writeWalkPose,
  writeWavePose,
} from '../src/lib/animations'

function expectFinitePose(pose: ReturnType<typeof createPose>) {
  expect(Number.isFinite(pose.rootY)).toBe(true)
  for (const part of [
    'head',
    'body',
    'rightArm',
    'leftArm',
    'rightLeg',
    'leftLeg',
  ] as const) {
    for (const value of pose[part]) expect(Number.isFinite(value)).toBe(true)
  }
}

describe('procedural animations', () => {
  it('creates subtle finite idle motion', () => {
    const pose = createPose()
    writeIdlePose(pose, 0)
    expectFinitePose(pose)
    const base = createPose()
    writeIdlePose(base, 0)

    let maxRootY = 0
    let maxLimb = 0
    for (let t = 0; t < 12; t += 0.3) {
      writeIdlePose(pose, t)
      expectFinitePose(pose)
      maxRootY = Math.max(maxRootY, Math.abs(pose.rootY))
      maxLimb = Math.max(
        maxLimb,
        Math.abs(pose.rightArm[0]),
        Math.abs(pose.rightArm[2]),
        Math.abs(pose.head[1]),
      )
    }
    expect(maxRootY).toBeLessThan(0.2)
    expect(maxLimb).toBeLessThan(0.2)
    expect(pose).not.toEqual(base)
  })

  it('animates an in-place walk cycle with opposite limbs', () => {
    const pose = createPose()
    writeWalkPose(pose, 0.215)
    expectFinitePose(pose)
    expect(pose.rightLeg[0]).not.toBe(0)
    expect(pose.rightLeg[0]).toBeCloseTo(-pose.leftLeg[0])
    expect(pose.rightArm[0]).toBeCloseTo(-pose.leftArm[0])
    expect(pose.rightArm[0]).toBeCloseTo(-pose.rightLeg[0] * (0.48 / 0.58))
    expect(Math.abs(pose.body[0])).toBeGreaterThan(0)
  })

  it('starts and ends the jump at rest with a clear airborne peak', () => {
    const pose = createPose()
    writeJumpPose(pose, 0)
    expect(pose.rootY).toBeCloseTo(0)
    writeJumpPose(pose, 1)
    expect(pose.rootY).toBeCloseTo(0)

    let peak = 0
    let peakProgress = 0
    for (let p = 0; p <= 1.0001; p += 0.01) {
      writeJumpPose(pose, p)
      expectFinitePose(pose)
      if (pose.rootY > peak) {
        peak = pose.rootY
        peakProgress = p
      }
    }
    expect(peak).toBeGreaterThan(3)
    expect(peakProgress).toBeGreaterThan(0.35)
    expect(peakProgress).toBeLessThan(0.6)
    expect(ANIMATION_DURATIONS.jump).toBeGreaterThan(500)
  })

  it('raises the arm and sweeps it side-to-side for a wave', () => {
    const pose = createPose()
    writeWavePose(pose, 0)
    expect(pose.rightArm[0]).toBeCloseTo(0)
    expect(pose.rightArm[2]).toBeCloseTo(0)
    writeWavePose(pose, 1)
    expect(pose.rightArm[0]).toBeCloseTo(0)
    expect(pose.rightArm[2]).toBeCloseTo(0)

    let minZ = 0
    let maxZ = 0
    for (let p = 0.2; p <= 0.8; p += 0.02) {
      writeWavePose(pose, p)
      expectFinitePose(pose)
      expect(pose.rightArm[0]).toBeLessThan(-1.8)
      minZ = Math.min(minZ, pose.rightArm[2])
      maxZ = Math.max(maxZ, pose.rightArm[2])
    }
    expect(maxZ - minZ).toBeGreaterThan(0.3)
    expect(pose.head).toEqual([0, 0, 0])
    expect(pose.body).toEqual([0, 0, 0])
  })

  it('adds a forward-leaning stride pose for walking jumps without translation', () => {
    const vertical = createPose()
    const forward = createPose()
    writeJumpPose(vertical, 0.42, false)
    writeJumpPose(forward, 0.42, true)
    expectFinitePose(forward)

    // Same vertical hop, but the forward jump leans and strides in place.
    expect(forward.rootY).toBeCloseTo(vertical.rootY)
    expect(forward.body[0]).toBeGreaterThan(vertical.body[0])
    expect(forward.rightLeg[0]).toBeLessThan(0)
    expect(forward.leftLeg[0]).toBeGreaterThan(0)
    expect(forward.rightArm[0]).toBeGreaterThan(0)
    expect(forward.leftArm[0]).toBeLessThan(0)

    writeJumpPose(forward, 0, true)
    expect(forward.body[0]).toBeCloseTo(0)
    expect(forward.rightLeg[0]).toBeCloseTo(0)
    writeJumpPose(forward, 1, true)
    expect(forward.body[0]).toBeCloseTo(0)
    expect(forward.rightLeg[0]).toBeCloseTo(0)
  })

  it('damps toward a target pose and exposes part rotations', () => {
    const current = createPose()
    const target = createPose()
    target.rootY = 2
    target.head[1] = 0.5
    dampPose(current, target, 20, 1 / 60)
    expect(current.rootY).toBeGreaterThan(0)
    expect(current.rootY).toBeLessThan(2)
    expect(getPoseRotation(current, 'head')).toBe(current.head)
    resetPose(current)
    expect(current.rootY).toBe(0)
    expect(current.head).toEqual([0, 0, 0])
  })

  it('blends action poses in and out smoothly over the base pose', () => {
    expect(getActionBlendWeight(0)).toBe(0)
    expect(getActionBlendWeight(0.14)).toBeCloseTo(1)
    expect(getActionBlendWeight(0.5)).toBeCloseTo(1)
    expect(getActionBlendWeight(0.82)).toBeCloseTo(1)
    expect(getActionBlendWeight(1)).toBe(0)

    const base = createPose()
    const action = createPose()
    const out = createPose()
    base.rightLeg[0] = -0.5
    base.rootY = 0.1
    action.rightLeg[0] = 0.3
    action.rootY = 2

    blendPose(out, base, action, 0)
    expect(out.rightLeg[0]).toBeCloseTo(-0.5)
    expect(out.rootY).toBeCloseTo(0.1)

    blendPose(out, base, action, 1)
    expect(out.rightLeg[0]).toBeCloseTo(0.3)
    expect(out.rootY).toBeCloseTo(2)

    blendPose(out, base, action, 0.5)
    expect(out.rightLeg[0]).toBeCloseTo(-0.1)
    expect(out.rootY).toBeCloseTo(1.05)
  })
})
