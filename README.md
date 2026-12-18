# mc-skin3d

**Docs & live playground: https://mc-skin3d.crqch.dev/**

<a href="https://mc-skin3d.crqch.dev/">
  <img src="./assets/demo.gif" alt="Live mc-skin3d playground demo" width="880" />
</a>

[![npm version](https://img.shields.io/npm/v/mc-skin3d.svg)](https://www.npmjs.com/package/mc-skin3d)
[![CI](https://github.com/crqch/mc-skin3d/actions/workflows/ci.yml/badge.svg)](https://github.com/crqch/mc-skin3d/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![changelog](https://img.shields.io/badge/changelog-view-blue.svg)](./CHANGELOG.md)
[![GitHub](https://img.shields.io/badge/GitHub-crqch%2Fmc--skin3d-181717.svg)](https://github.com/crqch/mc-skin3d)

Framework-agnostic 3D Minecraft skin viewer built on [Three.js](https://threejs.org/), with optional React, Vue, and Svelte wrappers.

- Dependency-light core: only `three` is required at runtime
- Optional wrappers at `mc-skin3d/react`, `mc-skin3d/vue`, and `mc-skin3d/svelte`
- Pixel-perfect textures (`NearestFilter`, sRGB color space)
- Inner and outer skin layers with smooth alpha-tested transitions, including transparent body parts
- Classic and slim (Alex) arm models, with corrected left/right UV mapping and seam-safe atlas UVs
- Smooth pose transitions, multi-layer interrupted crossfades, and frame-rate independent auto-spin
- Always-on idle breathing plus event-driven jump, walk, and wave animations with lifecycle events
- Damped orbit / zoom / pan controls, wireframe mode, expanded pose, adjustable outer layer depth
- Strict TypeScript, ESM + CJS builds, no required CSS, cleans up WebGL resources on unmount, and pauses rendering while offscreen
- Includes a docs website and live playground at https://mc-skin3d.crqch.dev/

## Comparison

| | mc-skin3d | skinview3d | skin3d |
| --- | --- | --- | --- |
| Core bundle (min + gzip)* | ~7.2 kB | ~7.7 kB | ~7.9 kB |
| Framework wrappers | Vanilla, React, Vue, Svelte | Vanilla | Vanilla |
| Animations | Idle, jump, walk, wave; event triggers and lifecycle events | Idle, walk, run, fly, wave, crouch, hit, swim classes | Idle, walk, run, fly, wave, crouch, hit classes |
| Extras | Pixel-perfect inner/outer layers, slim/classic arms, seam-safe UVs, event API | Capes, elytra, ears, name tags, HD skins, slim auto-detection | Capes, elytra, ears, name tags, HD skins, lighting, backgrounds |
| License | MIT | MIT | MIT |

\* Approximate minified ESM entry size gzipped, with Three.js and package dependencies externalized, measured December 2026 (`skinview3d` 3.4.2, `skin3d` 0.2.0, `mc-skin3d` 0.1.1). Excludes Three.js and other dependencies.

## Installation

One-line install per stack:

| Vanilla / any framework | React 19 | Vue 3.5+ | Svelte 5+ |
| --- | --- | --- | --- |
| `npm i mc-skin3d` | `npm i mc-skin3d react react-dom` | `npm i mc-skin3d vue` | `npm i mc-skin3d svelte` |

`npm` installs the required `three` peer automatically; with pnpm or Yarn, add `three` if it is not auto-installed. The framework packages are only needed for their optional wrapper entry points.

Peer requirements:

- `three` >= 0.159 (required)
- `react` / `react-dom` >= 19 (optional, `mc-skin3d/react`)
- `vue` >= 3.5 (optional, `mc-skin3d/vue`)
- `svelte` >= 5 (optional, `mc-skin3d/svelte`)

## React usage

```tsx
'use client'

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
}
```

The `mc-skin3d/react` entry is marked with `'use client'`. In Next.js App Router, render it from a client component.

## Vue usage

```vue
<script setup lang="ts">
import { SkinViewer3D } from 'mc-skin3d/vue'

defineProps<{ skin: string }>()
</script>

<template>
  <SkinViewer3D
    :skin="skin"
    :width="400"
    :height="500"
    :character-options="{ slim: true, autoSpin: true, outerLayerDepth: 0.5 }"
    @load="() => console.log('loaded')"
    @error="(error) => console.error(error)"
  />
</template>
```

The Vue wrapper accepts the same props as the React wrapper (except `onLoad` / `onError` are `load` / `error` events). It also emits `animationstart` / `animationend`, forwards `onEvent`, and exposes `trigger` / `playAnimation` through a template ref. `class` and `style` attributes fall through onto the viewer wrapper.

## Svelte usage

```svelte
<script>
  import SkinViewer3D from 'mc-skin3d/svelte'

  let { skin } = $props()
</script>

<SkinViewer3D
  {skin}
  width={400}
  height={500}
  characterOptions={{ slim: true, autoSpin: true, outerLayerDepth: 0.5 }}
  onLoad={() => console.log('loaded')}
  onError={(error) => console.error(error)}
/>
```

The Svelte 5 component is written in plain JavaScript (no TypeScript preprocessor required) and accepts `skin`, `base64`, `width`, `height`, `characterOptions`, `dpr`, `ariaLabel`, `className` / `class`, `style`, `onLoad`, `onError`, and `onEvent`. Exported component methods `trigger(event)` and `playAnimation(name)` are available through `bind:this` or the value returned by `mount()`. TypeScript declarations are included.

## Vanilla / framework-agnostic usage

The `mc-skin3d` core works with any framework or plain DOM. Give the container a size with CSS; the viewer appends a WebGL canvas that fills it.

```ts
import { createSkinViewer } from 'mc-skin3d'

const container = document.querySelector<HTMLElement>('#skin')!

const viewer = createSkinViewer(container, {
  skin: skinData,
  characterOptions: {
    slim: true,
    autoSpin: true,
    outerLayerDepth: 0.5,
  },
  onLoad: () => console.log('skin loaded'),
  onError: (error) => console.error(error),
})

viewer.setSkin(nextSkin)
viewer.setCharacterOptions({ slim: false, mode: 'wireframe' })
viewer.setDpr([1, 2])
viewer.trigger('jump')
viewer.dispose()
```

## Animations & events

The viewer runs a subtle idle breathing loop by default and accepts animation commands through `trigger(event)` / `playAnimation(name)`:

| Event / animation | Behavior |
| --- | --- |
| `idle` (default) | Gentle breathing, arm sway, and head movement loop. |
| `jump` | One-shot smooth hop with anticipation, takeoff, airborne arc, and landing (~900 ms). Repeated jump events while jumping are skipped; jumping while walking uses a forward-leaning stride pose while staying centered. |
| `walk` | Looping in-place Minecraft-style walk cycle with opposite arm/leg swings. |
| `wave` | One-shot friendly shoulder-height arm wave (~1200 ms). |
| `idle` / `stop` | Cancels jump/wave/walk and returns to the idle loop. |
| `none` / `off` | Stops every animation including idle, leaving the avatar completely still until another animation event is triggered. |

```ts
import { createSkinViewer } from 'mc-skin3d'

const viewer = createSkinViewer(container, {
  skin: skinData,
  onEvent: (event) => {
    // { type: 'animationstart' | 'animationend', animation: 'jump' | 'walk' | 'wave' }
    console.log(event.type, event.animation)
  },
})

viewer.trigger('jump')
viewer.playAnimation('wave')

const unsubscribe = viewer.on('animationstart', (event) => {
  console.log('started', event.animation)
})
viewer.on('*', (event) => console.log(event))
unsubscribe()
viewer.trigger('walk')
viewer.trigger('jump') // forward-leaping stride pose while walking
viewer.trigger('idle')
viewer.trigger('none') // freeze completely, no idle motion
```

`onEvent` receives every animation lifecycle event; `on(type, listener)` / `off(type, listener)` support `animationstart`, `animationend`, and `'*'`.

- **React**: pass `onEvent`, and use a `ref` typed as `SkinViewerHandle` for `trigger` / `playAnimation`.
- **Vue**: pass `:on-event`, listen with `@animationstart` / `@animationend`, or call exposed `trigger` / `playAnimation` through a template ref.
- **Svelte**: pass `onEvent`, and call exported `trigger` / `playAnimation` via `bind:this` or the mounted component instance.

`skin` can be:

- a raw base64 PNG string (the React wrapper also still accepts the deprecated `base64` prop),
- a `data:image/png;base64,...` data URL, or
- a remote/blob URL to a PNG.

Skin images must be square and at least 64×64 (multiples of 64 are supported for HD skins). Remote images need CORS headers that allow anonymous reads (`crossOrigin="anonymous"` is set automatically).

## React props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `skin` | `string` | — | Skin source (raw base64, data URL, or remote/blob URL). Required unless `base64` is used. |
| `base64` | `string` | — | Deprecated alias for `skin`. |
| `width` | `number \| string` | `400` | Viewer width. Numbers are treated as pixels. |
| `height` | `number \| string` | `500` | Viewer height. Numbers are treated as pixels. |
| `characterOptions` | `CharacterOptions` | `{}` | Character, animation, and camera options. |
| `className` | `string` | — | Class name applied to the viewer wrapper. |
| `style` | `CSSProperties` | — | Inline styles merged onto the viewer wrapper. |
| `dpr` | `number \| [number, number]` | `[1, 2]` | Device pixel ratio or clamp range. |
| `ariaLabel` | `string` | `"3D Minecraft skin viewer"` | Accessible label for the viewer wrapper. |
| `onLoad` | `() => void` | — | Called after a skin texture loads successfully. |
| `onError` | `(error: Error) => void` | — | Called when a skin source fails to load or is invalid. |
| `onEvent` | `(event: SkinViewerEvent) => void` | — | Called with animation lifecycle events (`animationstart` / `animationend`). |

## `characterOptions`

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `slim` | `boolean` | `false` | Use the 3-pixel-wide slim arm model (Alex). |
| `mode` | `"normal" \| "wireframe"` | `"normal"` | Render the textured skin or a wireframe view. |
| `characterExpanded` | `boolean` | `false` | Move head and limbs into the expanded pose. |
| `outerLayerDepth` | `number` | `0.5` | Extra total size added to outer layer boxes. |
| `transitionDuration` | `number` | `500` | Crossfade duration in ms when the skin changes. |
| `autoSpin` | `boolean` | `true` | Rotate the character while the user is not interacting. |
| `spinSpeed` | `number` | `0.5` | Auto-spin speed in radians per second. |
| `allowRotate` | `boolean` | `true` | Allow rotating the camera by dragging. |
| `allowZoom` | `boolean` | `true` | Allow zooming with the wheel or pinch gesture. |
| `allowPan` | `boolean` | `false` | Allow panning the camera. |
| `orbitDampingFactor` | `number` | `0.05` | OrbitControls damping factor between 0 and 1. |
| `cameraPos` | `[number, number, number]` | `[0, 0, 50]` | Initial camera position. |

Numeric options are validated at runtime: invalid values fall back to defaults, and out-of-range values are clamped. Options left out of `setCharacterOptions` revert to their defaults.

## Core API

Exports from `mc-skin3d`:

- `createSkinViewer(container, options?)` — creates and mounts a viewer.
- `SkinViewer3D` — the viewer class (`new SkinViewer3D(container, options?)`).
- `DEFAULT_CHARACTER_OPTIONS`, `resolveCharacterOptions(options?)` — defaults and validation helpers.
- TypeScript types: `CharacterOptions`, `ResolvedCharacterOptions`, `SkinViewer3DOptions`, `SkinViewerMode`.

Constructor options (`SkinViewer3DOptions`): `skin`, `characterOptions`, `dpr`, `onLoad`, `onError`, `onEvent`.

Instance methods:

| Method | Description |
| --- | --- |
| `setSkin(skin)` | Load a new skin with a smooth crossfade from the current skin. |
| `setCharacterOptions(options?)` | Replace character and camera options without recreating the WebGL context. |
| `setDpr(dpr?)` | Update pixel ratio or clamp range. |
| `trigger(event)` | Trigger an animation event: `jump`, `walk`, `wave`, `idle` / `stop`, or `none` / `off`. |
| `playAnimation(name)` | Typed wrapper around `trigger`. |
| `on(type, listener)` | Subscribe to `animationstart` / `animationend` (or `*`); returns an unsubscribe function. |
| `off(type, listener)` | Remove an event listener. |
| `resize()` | Re-measure the container and update renderer/camera sizing. |
| `getCharacterOptions()` | Return a copy of resolved options. |
| `dispose()` | Stop rendering, remove the canvas, and free geometries, textures, materials, and the WebGL context. |

## Docs website & playground

The docs site and live playground are available at **https://mc-skin3d.crqch.dev/**.

The repository contains a Vite-powered docs site and interactive playground (preset skins, PNG upload, live option controls, generated JSX, framework wrapper examples). Run it locally:

```bash
bun install
bun run dev
```

Build the site and the library:

```bash
bun run build       # library -> dist/
bun run build:docs  # docs website -> dist-docs/
```

## Development

```bash
bun install
bun run typecheck
bun run test
bun run build
```

Project structure:

```text
src/lib/     Framework-agnostic core (published as mc-skin3d)
src/react/   Optional React wrapper (published as mc-skin3d/react)
src/vue/     Optional Vue wrapper (published as mc-skin3d/vue)
src/svelte/  Optional Svelte wrapper (published as mc-skin3d/svelte)
src/site/    Docs website and playground
tests/       Vitest unit and component tests
```

Publishing is automated by `.github/workflows/publish.yml` when a GitHub release is published. Add an `NPM_TOKEN` repository secret first (or use npm trusted publishing with `id-token: write`). Before publishing manually, `prepublishOnly` runs typecheck, tests, and the library build.

The docs site is deployed separately at https://mc-skin3d.crqch.dev/; build it locally with `bun run build:docs`.

## License

[MIT](./LICENSE) © Michał Kosior
