import * as THREE from 'three'

export type CharacterPartId =
  | 'head'
  | 'body'
  | 'rightArm'
  | 'leftArm'
  | 'rightLeg'
  | 'leftLeg'

export type CharacterLayer = 'inner' | 'outer'

export interface CharacterPartDefinition {
  id: CharacterPartId
  innerUV: readonly [number, number]
  outerUV: readonly [number, number]
  /** Base box dimensions in Minecraft skin pixels. */
  size: readonly [number, number, number]
}

/**
 * Minecraft skin UV layout (64x64 modern format).
 *
 * Limb UVs follow the vanilla naming: the player's right arm/leg live on the
 * negative X side of the model (viewer's left when looking at the front).
 */
export const CHARACTER_PART_DEFINITIONS: readonly CharacterPartDefinition[] = [
  { id: 'head', innerUV: [0, 0], outerUV: [32, 0], size: [8, 8, 8] },
  { id: 'body', innerUV: [16, 16], outerUV: [16, 32], size: [8, 12, 4] },
  { id: 'rightArm', innerUV: [40, 16], outerUV: [40, 32], size: [4, 12, 4] },
  { id: 'leftArm', innerUV: [32, 48], outerUV: [48, 48], size: [4, 12, 4] },
  { id: 'rightLeg', innerUV: [0, 16], outerUV: [0, 32], size: [4, 12, 4] },
  { id: 'leftLeg', innerUV: [16, 48], outerUV: [0, 48], size: [4, 12, 4] },
] as const

export const CHARACTER_PART_IDS: readonly CharacterPartId[] =
  CHARACTER_PART_DEFINITIONS.map((part) => part.id)

/**
 * Local pivot points (relative to each part box center) used for rotations so
 * limbs swing from shoulders/hips and the head nods from the neck.
 */
export const CHARACTER_PART_PIVOTS: Record<
  CharacterPartId,
  readonly [number, number, number]
> = {
  head: [0, -4, 0],
  body: [0, 0, 0],
  rightArm: [2, 6, 0],
  leftArm: [-2, 6, 0],
  rightLeg: [0, 6, 0],
  leftLeg: [0, 6, 0],
}

const SLIM_ARM_PIVOTS: Record<'rightArm' | 'leftArm', readonly [number, number, number]> = {
  rightArm: [1.5, 6, 0],
  leftArm: [-1.5, 6, 0],
}

export function getCharacterPartPivot(
  partId: CharacterPartId,
  slim: boolean,
): readonly [number, number, number] {
  if (slim && (partId === 'rightArm' || partId === 'leftArm')) {
    return SLIM_ARM_PIVOTS[partId]
  }
  return CHARACTER_PART_PIVOTS[partId]
}

/**
 * Keeps face UVs a hair inside their atlas island. Without this, pixels on a
 * face edge can sample the neighbouring atlas island when a skin has large
 * transparent regions next to opaque ones (e.g. invisible legs), producing
 * thin colored seam lines.
 */
export const UV_INSET_PIXELS = 0.01

export function getPartSize(
  part: CharacterPartDefinition,
  slim: boolean,
): [number, number, number] {
  const [width, height, depth] = part.size
  if (slim && (part.id === 'rightArm' || part.id === 'leftArm')) {
    return [3, height, depth]
  }
  return [width, height, depth]
}

export function getPartTargetPosition(
  id: CharacterPartId,
  options: { characterExpanded: boolean; slim: boolean },
): [number, number, number] {
  const expanded = options.characterExpanded
  const slim = options.slim

  switch (id) {
    case 'head':
      return expanded ? [0, 12.5, 0] : [0, 10, 0]
    case 'body':
      return [0, 0, 0]
    case 'rightArm':
      return expanded ? [-9, 0, 0] : [slim ? -5.5 : -6, 0, 0]
    case 'leftArm':
      return expanded ? [9, 0, 0] : [slim ? 5.5 : 6, 0, 0]
    case 'rightLeg':
      return expanded ? [-2, -15, 0] : [-2, -12, 0]
    case 'leftLeg':
      return expanded ? [2, -15, 0] : [2, -12, 0]
  }
}

export function getPartTargetPositions(options: {
  characterExpanded: boolean
  slim: boolean
}): Record<CharacterPartId, [number, number, number]> {
  const positions = {} as Record<CharacterPartId, [number, number, number]>
  for (const part of CHARACTER_PART_DEFINITIONS) {
    positions[part.id] = getPartTargetPosition(part.id, options)
  }
  return positions
}

/**
 * Creates a BoxGeometry whose UVs map each face to the Minecraft skin layout.
 * `expansion` grows the box on all axes while keeping UV rectangles based on
 * the original dimensions (used for outer layers).
 */
export function createBoxWithUV(
  width: number,
  height: number,
  depth: number,
  u: number,
  v: number,
  textureWidth: number,
  textureHeight: number,
  expansion = 0,
): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(
    width + expansion,
    height + expansion,
    depth + expansion,
  )

  const toFaceVertices = (x1: number, y1: number, x2: number, y2: number) => [
    new THREE.Vector2(
      (x1 + UV_INSET_PIXELS) / textureWidth,
      1.0 - (y2 - UV_INSET_PIXELS) / textureHeight,
    ),
    new THREE.Vector2(
      (x2 - UV_INSET_PIXELS) / textureWidth,
      1.0 - (y2 - UV_INSET_PIXELS) / textureHeight,
    ),
    new THREE.Vector2(
      (x2 - UV_INSET_PIXELS) / textureWidth,
      1.0 - (y1 + UV_INSET_PIXELS) / textureHeight,
    ),
    new THREE.Vector2(
      (x1 + UV_INSET_PIXELS) / textureWidth,
      1.0 - (y1 + UV_INSET_PIXELS) / textureHeight,
    ),
  ]

  const top = toFaceVertices(u + depth, v, u + width + depth, v + depth)
  const bottom = toFaceVertices(u + width + depth, v, u + width * 2 + depth, v + depth)
  const left = toFaceVertices(u, v + depth, u + depth, v + depth + height)
  const front = toFaceVertices(u + depth, v + depth, u + width + depth, v + depth + height)
  const right = toFaceVertices(
    u + width + depth,
    v + depth,
    u + width + depth * 2,
    v + height + depth,
  )
  const back = toFaceVertices(
    u + width + depth * 2,
    v + depth,
    u + width * 2 + depth * 2,
    v + height + depth,
  )

  // BoxGeometry face order: +x, -x, +y, -y, +z, -z
  const uvRight = [right[3]!, right[2]!, right[0]!, right[1]!]
  const uvLeft = [left[3]!, left[2]!, left[0]!, left[1]!]
  const uvTop = [top[3]!, top[2]!, top[0]!, top[1]!]
  const uvBottom = [bottom[0]!, bottom[1]!, bottom[3]!, bottom[2]!]
  const uvFront = [front[3]!, front[2]!, front[0]!, front[1]!]
  const uvBack = [back[3]!, back[2]!, back[0]!, back[1]!]

  const newUVData: number[] = []
  for (const uvArray of [uvRight, uvLeft, uvTop, uvBottom, uvFront, uvBack]) {
    for (const uv of uvArray) {
      newUVData.push(uv.x, uv.y)
    }
  }

  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(newUVData, 2))
  return geometry
}

export interface CharacterBox {
  key: string
  partId: CharacterPartId
  layer: CharacterLayer
  geometry: THREE.BoxGeometry
}

/**
 * Builds all 12 geometries (6 inner + 6 outer) for a character. Callers own
 * the geometries and should dispose them when they are no longer used.
 */
export function createCharacterBoxes(options: {
  slim: boolean
  outerLayerDepth: number
}): CharacterBox[] {
  const boxes: CharacterBox[] = []

  for (const part of CHARACTER_PART_DEFINITIONS) {
    const [width, height, depth] = getPartSize(part, options.slim)
    const [innerU, innerV] = part.innerUV
    const [outerU, outerV] = part.outerUV

    boxes.push({
      key: `${part.id}-inner`,
      partId: part.id,
      layer: 'inner',
      geometry: createBoxWithUV(width, height, depth, innerU, innerV, 64, 64, 0),
    })
    boxes.push({
      key: `${part.id}-outer`,
      partId: part.id,
      layer: 'outer',
      geometry: createBoxWithUV(
        width,
        height,
        depth,
        outerU,
        outerV,
        64,
        64,
        options.outerLayerDepth,
      ),
    })
  }

  return boxes
}
