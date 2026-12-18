# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.1] - 2026-12-18

### Changed

- Relicensed the project under the MIT License with canonical MIT license text.
- Expanded README with the linked demo GIF at the top, per-framework install commands, npm/GitHub links, and a neutral comparison table.
- Updated docs site metadata and footer to MIT and removed legacy GitHub Pages references.

## [0.1.0] - 2026-12-18

Initial public release of `mc-skin3d`, a framework-agnostic 3D Minecraft skin viewer built on Three.js.

### Added

- **Framework-agnostic core** (`mc-skin3d`): `createSkinViewer` / `SkinViewer3D` with imperative `setSkin`, `setCharacterOptions`, `setDpr`, `resize`, `getCharacterOptions`, `trigger`, `playAnimation`, `on`, `off`, and `dispose` methods.
- **Optional framework wrappers**:
  - React 19 wrapper (`mc-skin3d/react`) with `onEvent`, `ref` handle (`trigger` / `playAnimation`), and loading/error overlays.
  - Vue 3 wrapper (`mc-skin3d/vue`) with `load` / `error` / `animationstart` / `animationend` events and exposed trigger methods.
  - Svelte 5 wrapper (`mc-skin3d/svelte`) in plain JavaScript with TypeScript declarations, `onEvent`, and exported trigger methods.
- **Skin rendering**:
  - Pixel-perfect textures (`NearestFilter`, sRGB output).
  - Inner and outer layers with depth-writing alpha blending and smooth cutout transitions.
  - Classic and slim (Alex) arm models with corrected left/right limb UV mapping.
  - Seam-safe atlas UVs that prevent bleed-through lines on transparent body parts.
  - Raw base64, data URL, and remote/blob URL skin sources with dimension validation.
  - Resource cleanup on unmount/replacement, cancelled texture loads, and paused rendering when offscreen.
- **Animations & events**:
  - Always-on subtle idle animation (breathing, sway, head motion).
  - One-shot smooth jump with anticipation, arc, and landing; repeated jump events while jumping are skipped; jumping while walking uses an in-place forward-leaping stride pose.
  - Looping in-place walk cycle with opposite arm/leg swing.
  - Smooth side-to-side wave animation.
  - `jump`, `walk`, `wave`, `idle` / `stop`, and `none` / `off` animation events.
  - `animationstart` / `animationend` lifecycle events via `onEvent`, `on`, and `off`.
  - Smooth crossfades between walking, jumping, and waving poses with pose damping and pivot-based limb rotations.
- **Camera & controls**:
  - Damped orbit controls with configurable rotate, zoom, and pan.
  - Frame-rate independent auto-spin that pauses during interaction.
  - Expanded pose, wireframe mode, outer layer depth, and camera position options.
  - Runtime validation and defaults for numeric options.
- **Documentation & demo**:
  - Vite docs website and interactive playground with skin presets, PNG upload, live option controls, generated JSX, framework usage tabs, and motion controls.
  - Per-skin slim-arm memory in the playground, with auto-spin off by default.
  - Docs and live playground available at https://mc-skin3d.crqch.dev/.
- **Tooling & release**:
  - ESM + CJS builds with TypeScript declarations and subpath exports for React, Vue, and Svelte.
  - 58-test Vitest suite covering core logic, animations, textures, geometry, and framework wrappers.
  - GitHub Actions for CI and npm publishing.
  - MIT license.
