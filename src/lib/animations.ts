import type { CharacterPartId } from './geometry'
import type { SkinAnimationName } from './types'

export type { SkinAnimationName } from './types'

export type SkinActionName = Exclude<SkinAnimationName, 'idle' | 'walk' | 'none'>

export const ANIMATION_DURATIONS: Record<SkinActionName, number> = {
  jump: 900,
  wave: 1200,
}

export interface CharacterPose {
  rootY: number
  head: [number, number, number]
  body: [number, number, number]
  rightArm: [number, number, number]
  leftArm: [number, number, number]
  rightLeg: [number, number, number]
  leftLeg: [number, number, number]
}

export function createPose(): CharacterPose {
  return {
    rootY: 0,
    head: [0, 0, 0],
    body: [0, 0, 0],
    rightArm: [0, 0, 0],
    leftArm: [0, 0, 0],
    rightLeg: [0, 0, 0],
    leftLeg: [0, 0, 0],
  }
}

export function resetPose(pose: CharacterPose): void {
  pose.rootY = 0
  pose.head[0] = pose.head[1] = pose.head[2] = 0
  pose.body[0] = pose.body[1] = pose.body[2] = 0
  pose.rightArm[0] = pose.rightArm[1] = pose.rightArm[2] = 0
  pose.leftArm[0] = pose.leftArm[1] = pose.leftArm[2] = 0
  pose.rightLeg[0] = pose.rightLeg[1] = pose.rightLeg[2] = 0
  pose.leftLeg[0] = pose.leftLeg[1] = pose.leftLeg[2] = 0
}

export function getPoseRotation(
  pose: CharacterPose,
  partId: CharacterPartId,
): readonly [number, number, number] {
  switch (partId) {
    case 'head':
      return pose.head
    case 'body':
      return pose.body
    case 'rightArm':
      return pose.rightArm
    case 'leftArm':
      return pose.leftArm
    case 'rightLeg':
      return pose.rightLeg
    case 'leftLeg':
      return pose.leftLeg
  }
}

export function dampPose(
  current: CharacterPose,
  target: CharacterPose,
  lambda: number,
  dt: number,
): void {
  const factor = 1 - Math.exp(-lambda * dt)
  current.rootY += (target.rootY - current.rootY) * factor

  for (const key of [
    'head',
    'body',
    'rightArm',
    'leftArm',
    'rightLeg',
    'leftLeg',
  ] as const) {
    const from = current[key]
    const to = target[key]
    from[0] += (to[0] - from[0]) * factor
    from[1] += (to[1] - from[1]) * factor
    from[2] += (to[2] - from[2]) * factor
  }
}

export function copyPose(target: CharacterPose, source: CharacterPose): void {
  target.rootY = source.rootY
  for (const key of [
    'head',
    'body',
    'rightArm',
    'leftArm',
    'rightLeg',
    'leftLeg',
  ] as const) {
    const to = target[key]
    const from = source[key]
    to[0] = from[0]
    to[1] = from[1]
    to[2] = from[2]
  }
}

/** Smoothly crossfades an action overlay (jump / wave) over the base pose. */
export function blendPose(
  target: CharacterPose,
  base: CharacterPose,
  action: CharacterPose,
  weight: number,
): void {
  const w = clamp01(weight)
  target.rootY = base.rootY + (action.rootY - base.rootY) * w
  for (const key of [
    'head',
    'body',
    'rightArm',
    'leftArm',
    'rightLeg',
    'leftLeg',
  ] as const) {
    const out = target[key]
    const from = base[key]
    const to = action[key]
    out[0] = from[0] + (to[0] - from[0]) * w
    out[1] = from[1] + (to[1] - from[1]) * w
    out[2] = from[2] + (to[2] - from[2]) * w
  }
}

/**
 * Fades one-shot actions in over the first 14% and back out over the final
 * 18%, so starting/ending a jump while walking never pops the limbs.
 */
export function getActionBlendWeight(progress: number): number {
  const p = clamp01(progress)
  const fadeIn = smoothstep(p / 0.14)
  const fadeOut = smoothstep((1 - p) / 0.18)
  return Math.min(fadeIn, fadeOut)
}

type Keyframe = readonly [progress: number, value: number]

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(value: number): number {
  const t = clamp01(value)
  return t * t * (3 - 2 * t)
}

function sampleKeyframes(progress: number, keys: readonly Keyframe[]): number {
  if (progress <= keys[0]![0]) return keys[0]![1]
  for (let index = 1; index < keys.length; index += 1) {
    const previous = keys[index - 1]!
    const next = keys[index]!
    if (progress <= next[0]) {
      const span = next[0] - previous[0]
      const local = span <= 0 ? 1 : (progress - previous[0]) / span
      const eased = smoothstep(local)
      return previous[1] + (next[1] - previous[1]) * eased
    }
  }
  return keys[keys.length - 1]![1]
}

/**
 * Gentle breathing and weight-shift loop. Minecraft avatars are static at
 * rest; this keeps that readable silhouette while adding subtle life.
 */
export function writeIdlePose(pose: CharacterPose, time: number): void {
  resetPose(pose)
  const breath = Math.sin(time * 1.7)
  const sway = Math.sin(time * 0.85)

  pose.rootY = breath * 0.1
  pose.head[0] = Math.sin(time * 1.05) * 0.018
  pose.head[1] = sway * 0.085
  pose.head[2] = Math.sin(time * 0.9) * 0.015
  pose.body[0] = Math.sin(time * 0.85 + 0.5) * 0.012
  pose.body[2] = sway * 0.009
  pose.rightArm[0] = Math.sin(time * 1.55 + 0.4) * 0.045
  pose.rightArm[2] = -0.055 - breath * 0.018
  pose.leftArm[0] = -Math.sin(time * 1.55 + 0.4) * 0.045
  pose.leftArm[2] = 0.055 + breath * 0.018
  pose.rightLeg[0] = Math.sin(time * 1.55) * 0.006
  pose.leftLeg[0] = -Math.sin(time * 1.55) * 0.006
}

/**
 * Minecraft-style in-place walk cycle with opposite arm/leg swing and a small
 * vertical bounce, smoothed with sine curves instead of stepped keyframes.
 */
export function writeWalkPose(pose: CharacterPose, time: number): void {
  resetPose(pose)
  const phase = (time * Math.PI * 2) / 0.86
  const swing = Math.sin(phase)

  pose.rootY = Math.sin(phase * 2) * 0.075
  pose.body[0] = 0.055
  pose.body[1] = swing * 0.07
  pose.head[0] = -0.035
  pose.head[1] = -swing * 0.035
  pose.rightLeg[0] = -swing * 0.58
  pose.leftLeg[0] = swing * 0.58
  pose.rightArm[0] = swing * 0.48
  pose.leftArm[0] = -swing * 0.48
  pose.rightArm[2] = -0.055
  pose.leftArm[2] = 0.055
}

/**
 * Smooth hop: short anticipation crouch, takeoff, a soft arc through the air,
 * and a compressed landing that eases back to idle. When `forward` is true
 * (jump triggered while walking), the pose leans into a forward leap with a
 * running stride instead of translating the model out of frame.
 */
export function writeJumpPose(
  pose: CharacterPose,
  progress: number,
  forward = false,
): void {
  resetPose(pose)
  const p = clamp01(progress)

  pose.rootY = sampleKeyframes(p, [
    [0, 0],
    [0.15, -0.9],
    [0.28, 0.6],
    [0.46, 4.6],
    [0.74, 0],
    [0.86, -0.85],
    [1, 0],
  ])

  const armSwing = sampleKeyframes(p, [
    [0, 0],
    [0.15, 0.5],
    [0.42, -0.78],
    [0.74, -0.36],
    [0.86, 0.1],
    [1, 0],
  ])
  const armOut = sampleKeyframes(p, [
    [0, 0],
    [0.15, 0.02],
    [0.42, 0.46],
    [0.74, 0.32],
    [0.86, 0.05],
    [1, 0],
  ])

  const bodyLean = sampleKeyframes(p, [
    [0, 0],
    [0.15, 0.13],
    [0.42, -0.07],
    [0.74, 0.05],
    [0.86, 0.11],
    [1, 0],
  ])
  const headTilt = sampleKeyframes(p, [
    [0, 0],
    [0.15, -0.05],
    [0.42, -0.15],
    [0.74, 0.04],
    [0.86, 0.05],
    [1, 0],
  ])

  if (forward) {
    const stride = sampleKeyframes(p, [
      [0, 0],
      [0.15, 0.1],
      [0.42, 0.52],
      [0.74, 0.24],
      [0.86, 0.05],
      [1, 0],
    ])
    const forwardLean = sampleKeyframes(p, [
      [0, 0],
      [0.15, 0.1],
      [0.42, 0.26],
      [0.74, 0.16],
      [0.86, 0.08],
      [1, 0],
    ])

    // Opposing stride: right leg leads, left arm leads, torso leans forward.
    pose.rightLeg[0] = -stride
    pose.leftLeg[0] = stride * 0.82
    pose.rightArm[0] = stride * 0.72
    pose.leftArm[0] = -stride * 0.9
    pose.rightArm[2] = -armOut * 0.55
    pose.leftArm[2] = armOut * 0.55
    pose.body[0] = bodyLean + forwardLean
    pose.head[0] = headTilt - forwardLean * 0.35
    return
  }

  pose.rightArm[0] = armSwing
  pose.leftArm[0] = armSwing
  pose.rightArm[2] = -armOut
  pose.leftArm[2] = armOut

  const legSwing = sampleKeyframes(p, [
    [0, 0],
    [0.15, 0.12],
    [0.42, -0.22],
    [0.74, 0.08],
    [0.86, 0],
    [1, 0],
  ])
  pose.rightLeg[0] = legSwing
  pose.leftLeg[0] = legSwing * 0.8

  pose.body[0] = bodyLean
  pose.head[0] = headTilt
}

/**
 * One-shot wave: lifts the character's right arm up and slightly forward
 * (rotation around X keeps it clear of the head), then sweeps the raised arm
 * side-to-side twice around Z so the hand visibly waves in front of the body.
 */
export function writeWavePose(pose: CharacterPose, progress: number): void {
  resetPose(pose)
  const p = clamp01(progress)

  const raise = sampleKeyframes(p, [
    [0, 0],
    [0.16, 1],
    [0.84, 1],
    [1, 0],
  ])
  const wavePhase = Math.min(1, Math.max(0, (p - 0.16) / 0.68))
  const wave = Math.sin(wavePhase * Math.PI * 2 * 2) * 0.22 * raise

  pose.rightArm[0] = -2.4 * raise
  pose.rightArm[2] = wave
  pose.leftArm[2] = 0.055
}
