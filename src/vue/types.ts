import type { CSSProperties } from 'vue'
import type {
  CharacterOptions,
  SkinViewerEventListener,
} from '../lib/types'

export type {
  CharacterOptions,
  ResolvedCharacterOptions,
  SkinAnimationName,
  SkinViewerEvent,
  SkinViewerEventListener,
  SkinViewerEventType,
  SkinViewerHandle,
  SkinViewerMode,
} from '../lib/types'

export interface SkinViewer3DProps {
  /** Skin source: raw base64, data URL, or remote/blob URL. */
  skin?: string
  /** Deprecated alias for `skin`. */
  base64?: string
  /** Viewer width. Numbers are interpreted as pixels. Default `400`. */
  width?: number | string
  /** Viewer height. Numbers are interpreted as pixels. Default `500`. */
  height?: number | string
  /** Character and camera options. All fields are optional. */
  characterOptions?: CharacterOptions
  /** Device pixel ratio or [min, max] clamp range. Default `[1, 2]`. */
  dpr?: number | [number, number]
  /** Accessible label for the viewer wrapper. Default `"3D Minecraft skin viewer"`. */
  ariaLabel?: string
  /** Class name applied to the viewer wrapper. */
  className?: string
  /** Inline styles merged onto the viewer wrapper. */
  style?: CSSProperties
  /** Called after a skin texture loads successfully. */
  onLoad?: () => void
  /** Called when a skin source fails to load or is not a valid skin image. */
  onError?: (error: Error) => void
  /** Receives animation lifecycle events (`animationstart` / `animationend`). */
  onEvent?: SkinViewerEventListener
}
