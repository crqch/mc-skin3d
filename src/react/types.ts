import type { CSSProperties } from 'react'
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

type SkinSourceProps =
  | { skin: string; base64?: string }
  | { base64: string; skin?: string }

export interface SkinViewerShellProps {
  /** CSS class name applied to the viewer wrapper. */
  className?: string
  /** Inline styles merged onto the viewer wrapper. */
  style?: CSSProperties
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
  /** Called after a skin texture has loaded successfully. */
  onLoad?: () => void
  /** Called when a skin source fails to load or is not a valid skin image. */
  onError?: (error: Error) => void
  /** Receives animation lifecycle events (`animationstart` / `animationend`). */
  onEvent?: SkinViewerEventListener
}

export type SkinViewer3DProps = SkinSourceProps & SkinViewerShellProps
