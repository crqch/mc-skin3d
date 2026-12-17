import fs from 'node:fs'
import path from 'node:path'

const sourceDir = path.resolve('src/svelte')
const outputDir = path.resolve('dist/svelte')

fs.mkdirSync(outputDir, { recursive: true })
let component = fs.readFileSync(path.join(sourceDir, 'SkinViewer3D.svelte'), 'utf8')
component = component
  .replaceAll("from '../lib/SkinViewer3D'", "from '../index.js'")
  .replaceAll("from '../lib/options'", "from '../index.js'")
fs.writeFileSync(path.join(outputDir, 'SkinViewer3D.svelte'), component)

fs.writeFileSync(
  path.join(outputDir, 'index.js'),
  `export { default } from './SkinViewer3D.svelte'\nexport { default as SkinViewer3D } from './SkinViewer3D.svelte'\n`,
)

fs.writeFileSync(
  path.join(outputDir, 'index.d.ts'),
  `import type { Component } from 'svelte'
import type {
  CharacterOptions,
  SkinAnimationName,
  SkinViewerEventListener,
} from '../index'

export type {
  CharacterOptions,
  ResolvedCharacterOptions,
  SkinAnimationName,
  SkinViewerEvent,
  SkinViewerEventListener,
  SkinViewerEventType,
  SkinViewerHandle,
  SkinViewerMode,
} from '../index'

export interface SkinViewer3DProps {
  /** Skin source: raw base64, data URL, or remote/blob URL. */
  skin?: string
  /** Deprecated alias for \`skin\`. */
  base64?: string
  /** Viewer width. Numbers are interpreted as pixels. Default \`400\`. */
  width?: number | string
  /** Viewer height. Numbers are interpreted as pixels. Default \`500\`. */
  height?: number | string
  /** Character and camera options. All fields are optional. */
  characterOptions?: CharacterOptions
  /** Device pixel ratio or [min, max] clamp range. Default \`[1, 2]\`. */
  dpr?: number | [number, number]
  /** Accessible label for the viewer wrapper. Default \`"3D Minecraft skin viewer"\`. */
  ariaLabel?: string
  /** Class name applied to the viewer wrapper. */
  className?: string
  /** Class name applied to the viewer wrapper (Svelte \`class\` attribute). */
  class?: string
  /** Inline styles merged onto the viewer wrapper. */
  style?: string
  /** Called after a skin texture loads successfully. */
  onLoad?: () => void
  /** Called when a skin source fails to load or is not a valid skin image. */
  onError?: (error: Error) => void
  /** Receives animation lifecycle events (\`animationstart\` / \`animationend\`). */
  onEvent?: SkinViewerEventListener
}

export interface SkinViewer3DExports {
  trigger(event: string): boolean
  playAnimation(animation: SkinAnimationName): void
}

export declare const SkinViewer3D: Component<SkinViewer3DProps, SkinViewer3DExports>
export default SkinViewer3D
`,
)
