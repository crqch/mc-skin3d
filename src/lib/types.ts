export type SkinViewerMode = 'normal' | 'wireframe'

export type SkinAnimationName = 'idle' | 'jump' | 'walk' | 'wave' | 'none'

export type SkinViewerEventType = 'animationstart' | 'animationend'

export interface SkinViewerEvent {
  type: SkinViewerEventType
  animation: SkinAnimationName
}

export type SkinViewerEventListener = (event: SkinViewerEvent) => void

export interface SkinViewerHandle {
  trigger(event: string): boolean
  playAnimation(animation: SkinAnimationName): void
}

export type SkinViewerStatusState = 'loading' | 'ready' | 'error'

export interface SkinViewerStatus {
  state: SkinViewerStatusState
  error: Error | null
}

/**
 * Options controlling how the Minecraft character is rendered and behaves.
 */
export interface CharacterOptions {
  /** Moves the head and limbs into the classic "expanded" pose. Default `false`. */
  characterExpanded?: boolean
  /** Use the 3-pixel-wide slim arm model (Alex). Default `false`. */
  slim?: boolean
  /** `"normal"` renders the skin texture, `"wireframe"` renders the geometry. Default `"normal"`. */
  mode?: SkinViewerMode
  /** Crossfade duration in milliseconds when the skin source changes. Default `500`. */
  transitionDuration?: number
  /** Extra size added to the outer layer geometry (total, not per side). Default `0.5`. */
  outerLayerDepth?: number
  /** Allow zooming with the mouse wheel / pinch. Default `true`. */
  allowZoom?: boolean
  /** Allow panning the camera. Default `false`. */
  allowPan?: boolean
  /** Allow rotating the camera by dragging. Default `true`. */
  allowRotate?: boolean
  /** Initial camera position. Default `[0, 0, 50]`. */
  cameraPos?: [number, number, number]
  /** OrbitControls damping factor between `0` and `1`. Default `0.05`. */
  orbitDampingFactor?: number
  /** Rotate the character automatically while the user is not interacting. Default `true`. */
  autoSpin?: boolean
  /** Auto-spin speed in radians per second. Default `0.5`. */
  spinSpeed?: number
}

/** Internal version of {@link CharacterOptions} with every value resolved. */
export interface ResolvedCharacterOptions {
  characterExpanded: boolean
  slim: boolean
  mode: SkinViewerMode
  transitionDuration: number
  outerLayerDepth: number
  allowZoom: boolean
  allowPan: boolean
  allowRotate: boolean
  cameraPos: [number, number, number]
  orbitDampingFactor: number
  autoSpin: boolean
  spinSpeed: number
}

/**
 * Framework-agnostic viewer options. `skin` supports raw base64, data URLs,
 * and remote/blob URLs.
 */
export interface SkinViewer3DOptions {
  skin?: string
  characterOptions?: CharacterOptions
  /** Device pixel ratio or [min, max] clamp range. Default `[1, 2]`. */
  dpr?: number | [number, number]
  onLoad?: () => void
  onError?: (error: Error) => void
  /** Receives animation lifecycle events (`animationstart` / `animationend`). */
  onEvent?: SkinViewerEventListener
}
