import type { CharacterOptions, ResolvedCharacterOptions, SkinViewerMode } from './types'

export const DEFAULT_CHARACTER_OPTIONS: Readonly<ResolvedCharacterOptions> = Object.freeze({
  characterExpanded: false,
  slim: false,
  mode: 'normal',
  transitionDuration: 500,
  outerLayerDepth: 0.5,
  allowZoom: true,
  allowPan: false,
  allowRotate: true,
  cameraPos: [0, 0, 50] as [number, number, number],
  orbitDampingFactor: 0.05,
  autoSpin: true,
  spinSpeed: 0.5,
})

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function readNumber(
  value: unknown,
  fallback: number,
  limits?: { min?: number; max?: number },
): number {
  const numeric =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
        ? Number(value)
        : Number.NaN

  if (!Number.isFinite(numeric)) return fallback
  if (limits?.min !== undefined && numeric < limits.min) return limits.min
  if (limits?.max !== undefined && numeric > limits.max) return limits.max
  return numeric
}

function readMode(value: unknown, fallback: SkinViewerMode): SkinViewerMode {
  return value === 'wireframe' || value === 'normal' ? value : fallback
}

function readCameraPos(
  value: unknown,
  fallback: [number, number, number],
): [number, number, number] {
  if (!Array.isArray(value) || value.length !== 3) return [...fallback]
  const [x, y, z] = value.map((component) => Number(component))
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
    return [...fallback]
  }
  return [x!, y!, z!]
}

/**
 * Resolves user options against {@link DEFAULT_CHARACTER_OPTIONS} and guards
 * against invalid runtime values (NaN, wrong types, out-of-range numbers).
 */
export function resolveCharacterOptions(
  options?: CharacterOptions | null,
): ResolvedCharacterOptions {
  const input = options ?? {}
  const defaults = DEFAULT_CHARACTER_OPTIONS

  return {
    characterExpanded: readBoolean(input.characterExpanded, defaults.characterExpanded),
    slim: readBoolean(input.slim, defaults.slim),
    mode: readMode(input.mode, defaults.mode),
    transitionDuration: readNumber(input.transitionDuration, defaults.transitionDuration, {
      min: 0,
    }),
    outerLayerDepth: readNumber(input.outerLayerDepth, defaults.outerLayerDepth, {
      min: 0,
      max: 16,
    }),
    allowZoom: readBoolean(input.allowZoom, defaults.allowZoom),
    allowPan: readBoolean(input.allowPan, defaults.allowPan),
    allowRotate: readBoolean(input.allowRotate, defaults.allowRotate),
    cameraPos: readCameraPos(input.cameraPos, defaults.cameraPos),
    orbitDampingFactor: readNumber(
      input.orbitDampingFactor,
      defaults.orbitDampingFactor,
      { min: 0, max: 1 },
    ),
    autoSpin: readBoolean(input.autoSpin, defaults.autoSpin),
    spinSpeed: readNumber(input.spinSpeed, defaults.spinSpeed),
  }
}
