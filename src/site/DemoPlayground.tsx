import { ChevronDown, Upload } from 'lucide-react'
import {
  Suspense,
  lazy,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { ChangeEvent } from 'react'
import { DEFAULT_CHARACTER_OPTIONS } from '../lib/options'
import type {
  ResolvedCharacterOptions,
  SkinViewerHandle,
} from '../lib/types'
import { CodeBlock } from './CodeBlock'
import { SKIN_PRESETS } from './skins'

const SkinViewer3D = lazy(() =>
  import('../react/SkinViewer3D').then((module) => ({ default: module.default })),
)

const VIEW_ANGLES: ReadonlyArray<{ label: string; position: [number, number, number] }> = [
  { label: 'Front', position: [0, 0, 50] },
  { label: 'Side', position: [50, 0, 0] },
  { label: 'Back', position: [0, 0, -50] },
]

const MOTION_ACTIONS = [
  { id: 'jump', label: 'Jump' },
  { id: 'walk', label: 'Walk' },
  { id: 'wave', label: 'Wave' },
  { id: 'idle', label: 'Idle' },
  { id: 'none', label: 'None' },
] as const

interface ActiveSkin {
  id: string
  name: string
  data: string
  slim: boolean
}

function toDataUrl(raw: string): string {
  return raw.startsWith('data:') ? raw : `data:image/png;base64,${raw}`
}

function ViewerSkeleton() {
  return (
    <div
      role="status"
      className="flex h-[600px] w-full items-center justify-center rounded-lg border border-dashed border-hairline bg-canvas/40 text-xs text-faint"
    >
      Loading 3D viewer…
    </div>
  )
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`group flex min-h-[42px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-[13px] transition-colors ${
        checked
          ? 'border-indigo-300/45 bg-indigo-400/10 text-bone'
          : 'border-hairline bg-raised/60 text-mist hover:border-[#383b4d] hover:text-bone'
      }`}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border transition-colors ${
          checked
            ? 'border-indigo-300 bg-indigo-300'
            : 'border-hairline bg-canvas group-hover:border-faint'
        }`}
      >
        <span
          className={`h-2 w-2 rounded-[1px] bg-canvas transition-opacity ${
            checked ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </span>
    </button>
  )
}

function Slider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-baseline justify-between gap-2 text-[11px] text-mist">
        <span>{label}</span>
        <span className="font-mono text-[11px] text-faint">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="range h-6 w-full"
      />
    </label>
  )
}

export function DemoPlayground() {
  const [options, setOptions] = useState<ResolvedCharacterOptions>(() => ({
    ...DEFAULT_CHARACTER_OPTIONS,
    autoSpin: false,
    slim: SKIN_PRESETS[0]!.slim,
    cameraPos: [...DEFAULT_CHARACTER_OPTIONS.cameraPos],
  }))
  const [activeSkin, setActiveSkin] = useState<ActiveSkin>(() => ({
    id: SKIN_PRESETS[0]!.id,
    name: SKIN_PRESETS[0]!.name,
    data: SKIN_PRESETS[0]!.data,
    slim: SKIN_PRESETS[0]!.slim,
  }))
  const [skinSlim, setSkinSlim] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(SKIN_PRESETS.map((preset) => [preset.id, preset.slim])),
  )
  const [error, setError] = useState<string | null>(null)
  const [lastEvent, setLastEvent] = useState<string | null>(null)
  const viewerRef = useRef<SkinViewerHandle | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const updateOption = useCallback(
    <K extends keyof ResolvedCharacterOptions,>(
      key: K,
      value: ResolvedCharacterOptions[K],
    ) => {
      setOptions((previous) => ({ ...previous, [key]: value }))
    },
    [],
  )

  const handleFile = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please choose a PNG image of a Minecraft skin.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setError('Could not read that image file.')
        return
      }
      setError(null)
      const id = `upload:${file.name}:${file.lastModified}:${file.size}`
      const nextSlim = skinSlim[id] ?? options.slim
      setActiveSkin({ id, name: file.name, data: reader.result, slim: nextSlim })
      setSkinSlim((previous) => ({ ...previous, [id]: nextSlim }))
      setOptions((previous) => ({ ...previous, slim: nextSlim }))
    }
    reader.onerror = () => setError('Could not read that image file.')
    reader.readAsDataURL(file)
  }, [options.slim, skinSlim])

  const generatedCode = useMemo(
    () => `<SkinViewer3D
  skin={skinData}
  width={400}
  height={600}
  characterOptions={{
    slim: ${options.slim},
    mode: "${options.mode}",
    characterExpanded: ${options.characterExpanded},
    outerLayerDepth: ${options.outerLayerDepth},
    transitionDuration: ${options.transitionDuration},
    autoSpin: ${options.autoSpin},
    spinSpeed: ${options.spinSpeed},
    allowRotate: ${options.allowRotate},
    allowZoom: ${options.allowZoom},
    allowPan: ${options.allowPan},
    orbitDampingFactor: ${options.orbitDampingFactor},
    cameraPos: [${options.cameraPos.join(', ')}],
  }}
/>`,
    [options],
  )

  return (
    <section id="demo" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 pb-16 pt-4">
      <h2 className="sr-only">Live playground</h2>

      <div className="overflow-hidden rounded-2xl border border-hairline bg-panel">
        <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_420px]">
          <div className="flex min-w-0 flex-col border-b border-hairline lg:border-b-0 lg:border-r">
            <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-mist">
                <span className="h-1.5 w-1.5 rounded-[2px] bg-emerald-300" />
                Live preview
              </div>
              <div className="flex items-center gap-3 text-[11px] text-faint">
                <span className="hidden font-mono sm:inline" title="12 boxes × 12 triangles each">
                  144 triangles
                </span>
                <span className="max-w-[200px] truncate text-mist">{activeSkin.name}</span>
              </div>
            </div>
            <div className="flex flex-1 items-center justify-center bg-[radial-gradient(circle_at_50%_36%,rgba(129,140,248,0.13),transparent_58%)] p-4 sm:p-6">
              <div className="w-full max-w-[520px]">
                <Suspense fallback={<ViewerSkeleton />}>
                  <SkinViewer3D
                    ref={viewerRef}
                    skin={activeSkin.data}
                    width="100%"
                    height={600}
                    characterOptions={options}
                    onLoad={() => setError(null)}
                    onError={(loadError) => setError(loadError.message)}
                    onEvent={(event) =>
                      setLastEvent(`${event.type} · ${event.animation}`)
                    }
                  />
                </Suspense>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-5 bg-[#0c0d12] p-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[13px] font-semibold text-bone">Skin</h3>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                  64×64 png
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {SKIN_PRESETS.map((preset) => {
                  const selected = activeSkin.id === preset.id
                  const presetSlim = skinSlim[preset.id] ?? preset.slim
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      title={preset.name}
                      aria-label={`Use ${preset.name} skin`}
                      aria-pressed={selected}
                      onClick={() => {
                        setError(null)
                        setActiveSkin({
                          id: preset.id,
                          name: preset.name,
                          data: preset.data,
                          slim: presetSlim,
                        })
                        setOptions((previous) => ({
                          ...previous,
                          slim: presetSlim,
                        }))
                      }}
                      className={`flex min-h-[68px] flex-col items-center gap-1 rounded-lg border p-1.5 transition-colors ${
                        selected
                          ? 'border-indigo-300/60 bg-indigo-400/10'
                          : 'border-hairline bg-raised/50 hover:border-[#383b4d]'
                      }`}
                    >
                      <img
                        src={toDataUrl(preset.data)}
                        alt=""
                        width={40}
                        height={40}
                        decoding="async"
                        draggable={false}
                        className="h-10 w-10 rounded-[4px] [image-rendering:pixelated]"
                      />
                      <span className="w-full truncate text-center text-[10px] text-mist">
                        {preset.name}
                      </span>
                    </button>
                  )
                })}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#343746] bg-canvas/30 p-1.5 text-mist transition-colors hover:border-indigo-300/60 hover:text-indigo-200"
                >
                  <Upload className="h-4 w-4" />
                  <span className="text-[10px]">Upload</span>
                </button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/*"
                className="sr-only"
                onChange={handleFile}
              />
              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-400/35 bg-red-400/10 px-3 py-2 text-xs leading-relaxed text-red-200"
                >
                  {error}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <h3 className="text-[13px] font-semibold text-bone">Display</h3>
              <div className="grid grid-cols-2 gap-2">
                <Toggle
                  label="Slim arms"
                  checked={options.slim}
                  onChange={(value) => {
                    updateOption('slim', value)
                    setSkinSlim((previous) => ({
                      ...previous,
                      [activeSkin.id]: value,
                    }))
                    setActiveSkin((previous) => ({ ...previous, slim: value }))
                  }}
                />
                <Toggle
                  label="Expanded pose"
                  checked={options.characterExpanded}
                  onChange={(value) => updateOption('characterExpanded', value)}
                />
                <Toggle
                  label="Wireframe"
                  checked={options.mode === 'wireframe'}
                  onChange={(value) => updateOption('mode', value ? 'wireframe' : 'normal')}
                />
                <Toggle
                  label="Auto spin"
                  checked={options.autoSpin}
                  onChange={(value) => updateOption('autoSpin', value)}
                />
                <Toggle
                  label="Rotate"
                  checked={options.allowRotate}
                  onChange={(value) => updateOption('allowRotate', value)}
                />
                <Toggle
                  label="Zoom"
                  checked={options.allowZoom}
                  onChange={(value) => updateOption('allowZoom', value)}
                />
                <Toggle
                  label="Pan"
                  checked={options.allowPan}
                  onChange={(value) => updateOption('allowPan', value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-[13px] font-semibold text-bone">Motion</h3>
                <span
                  aria-live="polite"
                  className="truncate font-mono text-[10px] text-faint"
                >
                  {lastEvent ?? 'idle loop'}
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1 rounded-lg border border-hairline bg-raised/60 p-1">
                {MOTION_ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    onClick={() => {
                      if (action.id === 'none') setLastEvent('motion · none')
                      viewerRef.current?.trigger(action.id)
                    }}
                    className="min-h-[38px] rounded-md px-1.5 py-1.5 text-xs text-mist transition-colors hover:bg-canvas hover:text-bone"
                  >
                    {action.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[13px] font-semibold text-bone">Tuning</h3>
              <div className="grid grid-cols-2 gap-x-4 gap-y-4">
                <Slider
                  label="Outer layer depth"
                  value={options.outerLayerDepth}
                  display={options.outerLayerDepth.toFixed(2)}
                  min={0}
                  max={2}
                  step={0.05}
                  onChange={(value) => updateOption('outerLayerDepth', value)}
                />
                <Slider
                  label="Transition duration"
                  value={options.transitionDuration}
                  display={`${options.transitionDuration} ms`}
                  min={0}
                  max={2000}
                  step={50}
                  onChange={(value) => updateOption('transitionDuration', value)}
                />
                <Slider
                  label="Spin speed"
                  value={options.spinSpeed}
                  display={`${options.spinSpeed.toFixed(2)} rad/s`}
                  min={0}
                  max={2}
                  step={0.05}
                  onChange={(value) => updateOption('spinSpeed', value)}
                />
                <Slider
                  label="Orbit damping"
                  value={options.orbitDampingFactor}
                  display={options.orbitDampingFactor.toFixed(2)}
                  min={0.01}
                  max={0.5}
                  step={0.01}
                  onChange={(value) => updateOption('orbitDampingFactor', value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[13px] font-semibold text-bone">Camera angle</h3>
              <div className="grid grid-cols-3 gap-1 rounded-lg border border-hairline bg-raised/60 p-1">
                {VIEW_ANGLES.map((view) => {
                  const active =
                    options.cameraPos[0] === view.position[0] &&
                    options.cameraPos[1] === view.position[1] &&
                    options.cameraPos[2] === view.position[2]
                  return (
                    <button
                      key={view.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateOption('cameraPos', [
                          view.position[0],
                          view.position[1],
                          view.position[2],
                        ])
                      }
                      className={`min-h-[38px] rounded-md px-2 py-1.5 text-xs transition-colors ${
                        active
                          ? 'bg-canvas text-bone'
                          : 'text-mist hover:text-bone'
                      }`}
                    >
                      {view.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <details className="group mt-4 overflow-hidden rounded-xl border border-hairline bg-panel">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-[13px] text-mist transition-colors hover:text-bone [&::-webkit-details-marker]:hidden">
          <span>Configuration code for this setup</span>
          <ChevronDown className="h-4 w-4 text-faint transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-hairline">
          <CodeBlock code={generatedCode} filename="Playground.tsx" flat />
        </div>
      </details>
    </section>
  )
}
