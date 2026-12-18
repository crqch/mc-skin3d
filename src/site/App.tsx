import {
  ArrowDown,
  Code2,
  Github,
  Layers,
  Orbit,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { CodeBlock, CopyButton } from './CodeBlock'
import { DemoPlayground } from './DemoPlayground'

const PACKAGE_MANAGERS = [
  { id: 'npm', label: 'npm', command: 'npm install mc-skin3d three' },
  { id: 'pnpm', label: 'pnpm', command: 'pnpm add mc-skin3d three' },
  { id: 'yarn', label: 'yarn', command: 'yarn add mc-skin3d three' },
  { id: 'bun', label: 'bun', command: 'bun add mc-skin3d three' },
] as const

const USAGE_CODE = `'use client'

import { SkinViewer3D } from 'mc-skin3d/react'

export function ProfileSkin({ skin }: { skin: string }) {
  return (
    <SkinViewer3D
      skin={skin}
      width={400}
      height={500}
      characterOptions={{
        slim: true,
        autoSpin: true,
        outerLayerDepth: 0.5,
      }}
    />
  )
}`

const VUE_CODE = `<script setup lang="ts">
import { SkinViewer3D } from 'mc-skin3d/vue'

defineProps<{ skin: string }>()
</script>

<template>
  <SkinViewer3D
    :skin="skin"
    :width="400"
    :height="500"
    :character-options="{ slim: true, autoSpin: true }"
  />
</template>`

const SVELTE_CODE = `<script>
  import SkinViewer3D from 'mc-skin3d/svelte'

  let { skin } = $props()
</script>

<SkinViewer3D
  {skin}
  width={400}
  height={500}
  characterOptions={{ slim: true, autoSpin: true }}
/>`

const VANILLA_CODE = `import { createSkinViewer } from 'mc-skin3d'

// Give the container a size with CSS (width / height).
const container = document.querySelector<HTMLElement>('#skin')!

const viewer = createSkinViewer(container, {
  skin: skinData,
  characterOptions: {
    slim: true,
    autoSpin: true,
    outerLayerDepth: 0.5,
  },
})

viewer.setSkin(nextSkin)
viewer.setCharacterOptions({ slim: false, mode: 'wireframe' })
viewer.on('animationstart', (event) => console.log(event.animation))
viewer.trigger('jump')

// Later:
viewer.dispose()`

const USAGE_EXAMPLES = [
  {
    id: 'react',
    label: 'React',
    filename: 'ProfileSkin.tsx',
    code: USAGE_CODE,
    note: 'The optional React wrapper lives at mc-skin3d/react. Pass onEvent and use a ref to trigger jump, walk, or wave animations.',
  },
  {
    id: 'vue',
    label: 'Vue',
    filename: 'ProfileSkin.vue',
    code: VUE_CODE,
    note: 'The Vue 3 wrapper lives at mc-skin3d/vue. It emits load, error, animationstart, and animationend events and exposes trigger methods through a ref.',
  },
  {
    id: 'svelte',
    label: 'Svelte',
    filename: 'ProfileSkin.svelte',
    code: SVELTE_CODE,
    note: 'The Svelte 5 wrapper lives at mc-skin3d/svelte. Pass onEvent and call exported trigger / playAnimation methods through bind:this or mount().',
  },
  {
    id: 'vanilla',
    label: 'Vanilla',
    filename: 'viewer.ts',
    code: VANILLA_CODE,
    note: 'The mc-skin3d core entry has no framework dependency. It mounts a WebGL canvas into any sized container element.',
  },
] as const

const FEATURES = [
  {
    icon: Zap,
    title: 'Smooth by design',
    description:
      'Idle breathing, event-driven jump, walk, and wave animations, frame-rate independent spin, and smooth skin crossfades.',
  },
  {
    icon: Layers,
    title: 'Accurate layers',
    description:
      'Inner and outer layers with alpha-tested cutouts, corrected left/right UVs, and classic or slim arms.',
  },
  {
    icon: Orbit,
    title: 'Interactive controls',
    description:
      'Damped orbit, zoom, and pan, plus wireframe, an expanded pose, adjustable outer layers, and camera presets.',
  },
  {
    icon: Code2,
    title: 'Framework-agnostic',
    description:
      'A dependency-light Three.js core for any stack, plus optional React 19, Vue 3, and Svelte 5 wrappers. Strict TypeScript, ESM and CJS bundles.',
  },
] as const

const VIEWER_PROPS = [
  {
    name: 'skin',
    type: 'string',
    defaultValue: '—',
    description:
      'Skin source: raw base64, data URL, or remote/blob URL. Square 64×64 or larger in multiples of 64. Required unless base64 is used.',
  },
  {
    name: 'base64',
    type: 'string',
    defaultValue: '—',
    description:
      'Deprecated alias for skin. Raw base64 strings, data URLs, and URLs are all accepted.',
  },
  {
    name: 'width',
    type: 'number | string',
    defaultValue: '400',
    description: 'Viewer width. Numbers are treated as pixels.',
  },
  {
    name: 'height',
    type: 'number | string',
    defaultValue: '500',
    description: 'Viewer height. Numbers are treated as pixels.',
  },
  {
    name: 'characterOptions',
    type: 'CharacterOptions',
    defaultValue: '{}',
    description: 'Character, animation, and camera options. Every field is optional.',
  },
  {
    name: 'className',
    type: 'string',
    defaultValue: '—',
    description: 'Class name applied to the viewer wrapper.',
  },
  {
    name: 'style',
    type: 'CSSProperties',
    defaultValue: '—',
    description: 'Inline styles merged onto the viewer wrapper.',
  },
  {
    name: 'dpr',
    type: 'number | [number, number]',
    defaultValue: '[1, 2]',
    description: 'Device pixel ratio range passed to the R3F canvas.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    defaultValue: '"3D Minecraft skin viewer"',
    description: 'Accessible label for the viewer wrapper.',
  },
  {
    name: 'onLoad',
    type: '() => void',
    defaultValue: '—',
    description: 'Called after a skin texture loads successfully.',
  },
  {
    name: 'onError',
    type: '(error: Error) => void',
    defaultValue: '—',
    description: 'Called when a skin source fails to load or is not a valid skin image.',
  },
  {
    name: 'onEvent',
    type: '(event: SkinViewerEvent) => void',
    defaultValue: '—',
    description:
      'Called with animation lifecycle events (animationstart / animationend) and their animation name.',
  },
] as const

const CHARACTER_OPTIONS = [
  { name: 'slim', type: 'boolean', defaultValue: 'false', description: 'Use the 3-pixel-wide slim arm model (Alex).' },
  { name: 'mode', type: '"normal" | "wireframe"', defaultValue: '"normal"', description: 'Render the textured skin or a wireframe view.' },
  { name: 'characterExpanded', type: 'boolean', defaultValue: 'false', description: 'Move head and limbs into the expanded pose.' },
  { name: 'outerLayerDepth', type: 'number', defaultValue: '0.5', description: 'Extra total size added to outer layer boxes.' },
  { name: 'transitionDuration', type: 'number', defaultValue: '500', description: 'Crossfade duration in milliseconds when the skin changes.' },
  { name: 'autoSpin', type: 'boolean', defaultValue: 'true', description: 'Rotate the character while the user is not interacting.' },
  { name: 'spinSpeed', type: 'number', defaultValue: '0.5', description: 'Auto-spin speed in radians per second.' },
  { name: 'allowRotate', type: 'boolean', defaultValue: 'true', description: 'Allow rotating the camera by dragging.' },
  { name: 'allowZoom', type: 'boolean', defaultValue: 'true', description: 'Allow zooming with the wheel or pinch gesture.' },
  { name: 'allowPan', type: 'boolean', defaultValue: 'false', description: 'Allow panning the camera.' },
  { name: 'orbitDampingFactor', type: 'number', defaultValue: '0.05', description: 'OrbitControls damping factor between 0 and 1.' },
  { name: 'cameraPos', type: '[number, number, number]', defaultValue: '[0, 0, 50]', description: 'Initial camera position and view sync target.' },
] as const

const CORE_API = [
  {
    name: 'createSkinViewer',
    type: '(container, options?) => SkinViewer3D',
    defaultValue: '—',
    description:
      'Creates and mounts the vanilla viewer into a sized container element. The SkinViewer3D constructor is also exported.',
  },
  {
    name: 'setSkin',
    type: '(skin: string) => void',
    defaultValue: '—',
    description:
      'Loads a new skin from raw base64, a data URL, or a remote/blob URL, crossfading from the current skin.',
  },
  {
    name: 'setCharacterOptions',
    type: '(options?: CharacterOptions) => void',
    defaultValue: '—',
    description: 'Replaces character and camera options without recreating the WebGL context.',
  },
  {
    name: 'trigger',
    type: '(event: string) => boolean',
    defaultValue: '—',
    description:
      'Triggers an animation event: jump, walk, wave, idle/stop, or none/off (stops all animation). Returns true when recognized.',
  },
  {
    name: 'playAnimation',
    type: '(animation: SkinAnimationName) => void',
    defaultValue: '—',
    description: 'Typed convenience wrapper around trigger().',
  },
  {
    name: 'on',
    type: '(type, listener) => () => void',
    defaultValue: '—',
    description:
      'Subscribes to animationstart / animationend events (or * for all) and returns an unsubscribe function.',
  },
  {
    name: 'off',
    type: '(type, listener) => void',
    defaultValue: '—',
    description: 'Removes a previously registered event listener.',
  },
  {
    name: 'setDpr',
    type: '(dpr?: number | [number, number]) => void',
    defaultValue: '—',
    description: 'Updates the renderer pixel ratio or clamp range.',
  },
  {
    name: 'resize',
    type: '() => void',
    defaultValue: '—',
    description: 'Re-measures the container and updates the renderer and camera aspect.',
  },
  {
    name: 'getCharacterOptions',
    type: '() => ResolvedCharacterOptions',
    defaultValue: '—',
    description: 'Returns a copy of the currently resolved viewer options.',
  },
  {
    name: 'dispose',
    type: '() => void',
    defaultValue: '—',
    description: 'Stops rendering, removes the canvas, and releases all WebGL resources.',
  },
] as const

interface PropRow {
  readonly name: string
  readonly type: string
  readonly defaultValue: string
  readonly description: string
}

function CubeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 2.75 20.25 7.5v9L12 21.25 3.75 16.5v-9L12 2.75Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M3.75 7.5 12 12.25l8.25-4.75M12 12.25v9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 12.25 20.25 7.5v9L12 21.25v-9Z" fill="currentColor" fillOpacity=".22" />
    </svg>
  )
}

function InstallSnippet() {
  const [managerId, setManagerId] =
    useState<(typeof PACKAGE_MANAGERS)[number]['id']>('npm')
  const manager =
    PACKAGE_MANAGERS.find((item) => item.id === managerId) ?? PACKAGE_MANAGERS[0]

  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-panel">
      <div className="flex items-center gap-1 border-b border-hairline px-2 py-1.5">
        {PACKAGE_MANAGERS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === managerId}
            onClick={() => setManagerId(item.id)}
            className={`min-h-[32px] rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
              item.id === managerId
                ? 'bg-indigo-400/15 text-indigo-200'
                : 'text-faint hover:text-bone'
            }`}
          >
            {item.label}
          </button>
        ))}
        <span className="ml-auto">
          <CopyButton value={manager.command} label="Copy install command" />
        </span>
      </div>
      <div
        className="no-scrollbar overflow-x-auto whitespace-normal px-4 py-3 font-mono text-xs text-mist lg:whitespace-nowrap"
        title={manager.command}
      >
        <span aria-hidden="true" className="select-none text-faint">
          ${' '}
        </span>
        {manager.command}
      </div>
    </div>
  )
}

function UsageTabs() {
  const [exampleId, setExampleId] =
    useState<(typeof USAGE_EXAMPLES)[number]['id']>('react')
  const example =
    USAGE_EXAMPLES.find((item) => item.id === exampleId) ?? USAGE_EXAMPLES[0]

  return (
    <div className="min-w-0 space-y-4">
      <div
        className="inline-flex flex-wrap rounded-lg border border-hairline bg-panel p-1"
        role="group"
        aria-label="Usage example"
      >
        {USAGE_EXAMPLES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={exampleId === item.id}
            onClick={() => setExampleId(item.id)}
            className={`min-h-[32px] rounded-md px-3 font-mono text-[11px] transition-colors ${
              exampleId === item.id
                ? 'bg-indigo-400/15 text-indigo-200'
                : 'text-faint hover:text-bone'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <CodeBlock code={example.code} filename={example.filename} />
      <p className="max-w-[65ch] text-xs leading-relaxed text-faint">
        {example.note}
      </p>
    </div>
  )
}

function PropsTable({ caption, rows }: { caption: string; rows: readonly PropRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-panel">
      <div className="hidden md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="border-b border-hairline bg-raised/60 text-[11px] uppercase tracking-[0.12em] text-faint">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Prop
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Type
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Default
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Description
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.map((row) => (
                <tr key={row.name} className="align-top">
                  <th
                    scope="row"
                    className="whitespace-nowrap px-4 py-3 text-left font-mono text-xs font-normal text-indigo-200"
                  >
                    {row.name}
                  </th>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-mist">
                    {row.type}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-faint">
                    {row.defaultValue}
                  </td>
                  <td className="px-4 py-3 text-[13px] leading-relaxed text-mist">
                    {row.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ul className="divide-y divide-hairline md:hidden" aria-label={caption}>
        {rows.map((row) => (
          <li key={row.name} className="space-y-1.5 px-4 py-3.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <code className="font-mono text-xs text-indigo-200">{row.name}</code>
              <span className="font-mono text-[11px] text-faint">
                default: {row.defaultValue}
              </span>
            </div>
            <p className="font-mono text-[11px] leading-relaxed text-mist">{row.type}</p>
            <p className="text-[13px] leading-relaxed text-mist">{row.description}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function App() {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <a
        href="#demo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-indigo-300 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-canvas"
      >
        Skip to playground
      </a>

      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <a
            href="#top"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-bone"
          >
            <CubeMark className="h-5 w-5 text-indigo-300" />
            <span className="font-display text-base font-bold tracking-[-0.02em]">
              mc-skin3d
            </span>
          </a>
          <nav aria-label="Page sections" className="hidden items-center gap-6 text-[13px] text-mist sm:flex">
            <a className="transition-colors hover:text-bone" href="#demo">
              Playground
            </a>
            <a className="transition-colors hover:text-bone" href="#features">
              Features
            </a>
            <a className="transition-colors hover:text-bone" href="#usage">
              Usage
            </a>
            <a className="transition-colors hover:text-bone" href="#options">
              Options
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <a
              href="https://www.npmjs.com/package/mc-skin3d"
              target="_blank"
              rel="noreferrer"
              className="hidden min-h-[36px] items-center rounded-lg border border-hairline bg-panel px-3 font-mono text-[11px] font-semibold text-mist transition-colors hover:border-[#383b4d] hover:text-bone sm:inline-flex"
            >
              npm
            </a>
            <a
              href="https://github.com/crqch/mc-skin3d"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-hairline bg-panel px-3 text-xs font-medium text-mist transition-colors hover:border-[#383b4d] hover:text-bone"
            >
              <Github className="h-4 w-4" />
              GitHub
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="relative overflow-hidden">
          <div className="relative mx-auto w-full max-w-6xl px-5 pb-6 pt-10 sm:pt-14">
            <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-12">
              <h1 className="hero-reveal min-w-0 font-display text-[clamp(2.7rem,5.6vw,4.5rem)] font-extrabold leading-[0.94] tracking-[-0.035em] text-bone">
                Minecraft skins,
                <br />
                <span className="text-indigo-300">rendered in 3D.</span>
              </h1>

              <div className="hero-reveal hero-reveal-1 min-w-0">
                <p className="max-w-[60ch] text-base leading-relaxed text-mist">
                  Render Minecraft player skins with pixel-perfect textures, outer
                  layers, orbit controls, and smooth pose animations. A vanilla
                  Three.js core with optional React, Vue, and Svelte wrappers.
                </p>
                <div className="mt-5">
                  <InstallSnippet />
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <a
                    href="#demo"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-indigo-300 px-4 text-sm font-semibold text-canvas transition-colors hover:bg-indigo-200"
                  >
                    Try the playground
                    <ArrowDown className="h-4 w-4" />
                  </a>
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
                    MIT · ESM + CJS · Framework-agnostic
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <DemoPlayground />

        <section id="features" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-16">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-10 border-t border-hairline pt-12 lg:grid-cols-[0.78fr_1.22fr]">
            <div className="min-w-0">
              <h2 className="text-balance font-display text-4xl font-bold leading-[1.02] tracking-[-0.03em] text-bone sm:text-5xl">
                Built for the pixel grid.
              </h2>
              <p className="mt-4 max-w-[46ch] text-mist">
                Careful attention to animation timing, texture correctness, and
                clean WebGL resource management.
              </p>
            </div>
            <dl className="grid min-w-0 gap-x-8 gap-y-6 sm:grid-cols-2">
              {FEATURES.map((feature) => {
                const Icon = feature.icon
                return (
                  <div key={feature.title} className="border-t border-hairline pt-4">
                    <dt className="flex items-center gap-2 text-sm font-semibold text-bone">
                      <Icon className="h-4 w-4 text-indigo-300" />
                      {feature.title}
                    </dt>
                    <dd className="mt-2 text-sm leading-relaxed text-mist">
                      {feature.description}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </div>
        </section>

        <section id="usage" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-16">
          <div className="grid grid-cols-[minmax(0,1fr)] gap-10 border-t border-hairline pt-12 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="min-w-0">
              <h2 className="text-balance font-display text-4xl font-bold leading-[1.02] tracking-[-0.03em] text-bone sm:text-5xl">
                Install and render
              </h2>
              <p className="mt-4 max-w-[52ch] text-mist">
                The core needs only Three.js. Add React 19, Vue 3, or Svelte 5
                for the optional framework wrappers.
              </p>

              <div className="mt-8 space-y-6">
                <div className="border-t border-hairline pt-4">
                  <h3 className="text-sm font-semibold text-bone">Peer requirements</h3>
                  <ul className="mt-3 space-y-2 text-sm text-mist">
                    {[
                      'three 0.159+',
                      'react / react-dom 19+ (optional)',
                      'vue 3.5+ (optional)',
                      'svelte 5+ (optional)',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="mt-[7px] h-1 w-1 shrink-0 rounded-[1px] bg-indigo-300"
                        />
                        <span className="font-mono text-xs text-mist">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-hairline pt-4">
                  <h3 className="text-sm font-semibold text-bone">Skin sources</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">
                    Pass raw base64, a{' '}
                    <code className="font-mono text-xs text-indigo-200">data:</code> URL,
                    or a remote URL to{' '}
                    <code className="font-mono text-xs text-indigo-200">skin</code>. Images
                    must be square and at least 64×64 (multiples of 64 are supported
                    for HD skins). Remote images need CORS headers that allow
                    anonymous reads.
                  </p>
                </div>
              </div>
            </div>

            <UsageTabs />
          </div>
        </section>

        <section id="options" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-16">
          <div className="border-t border-hairline pt-12">
            <div className="min-w-0 max-w-[60ch]">
              <h2 className="text-balance font-display text-4xl font-bold leading-[1.02] tracking-[-0.03em] text-bone sm:text-5xl">
                Props and options
              </h2>
              <p className="mt-4 text-mist">
                Fully typed. Numeric inputs are validated at runtime and fall back
                to defaults when invalid.
              </p>
            </div>

            <div className="mt-8 min-w-0 space-y-10">
              <div className="min-w-0">
                <h3 className="mb-3 font-display text-xl font-semibold text-bone">
                  SkinViewer3D props
                </h3>
                <PropsTable caption="SkinViewer3D props" rows={VIEWER_PROPS} />
              </div>
              <div className="min-w-0">
                <h3 className="mb-3 font-display text-xl font-semibold text-bone">
                  characterOptions
                </h3>
                <PropsTable caption="characterOptions" rows={CHARACTER_OPTIONS} />
              </div>
              <div className="min-w-0">
                <h3 className="mb-3 font-display text-xl font-semibold text-bone">
                  Framework-agnostic core API
                </h3>
                <PropsTable caption="Core API" rows={CORE_API} />
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-xs text-faint sm:flex-row">
          <p>
            mc-skin3d · MIT licensed · Built by{' '}
            <a
              href="https://crqch.dev"
              target="_blank"
              rel="noreferrer"
              className="text-mist underline-offset-2 transition-colors hover:text-bone hover:underline"
            >
              crqch
            </a>
          </p>
          <div className="flex items-center gap-5">
            <a className="transition-colors hover:text-bone" href="#demo">
              Playground
            </a>
            <a
              className="transition-colors hover:text-bone"
              href="https://www.npmjs.com/package/mc-skin3d"
              target="_blank"
              rel="noreferrer"
            >
              npm
            </a>
            <a
              className="transition-colors hover:text-bone"
              href="https://github.com/crqch/mc-skin3d"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
