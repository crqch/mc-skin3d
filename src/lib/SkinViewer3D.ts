import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import {
  CHARACTER_PART_IDS,
  createCharacterBoxes,
  getPartTargetPositions,
} from './geometry'
import type { CharacterBox, CharacterPartId } from './geometry'
import { createSkinMaterial } from './materials'
import type { SkinMaterial } from './materials'
import { resolveCharacterOptions } from './options'
import { isAbortError, loadSkinTexture } from './texture'
import type {
  CharacterOptions,
  ResolvedCharacterOptions,
  SkinViewer3DOptions,
} from './types'

const MAX_TEXTURE_SLOTS = 4

interface TextureLayer {
  texture: THREE.Texture
  weight: number
}

interface TextureTransition {
  elapsedMs: number
  durationMs: number
  fromWeights: number[]
  targetIndex: number
}

function areCharacterOptionsEqual(
  a: ResolvedCharacterOptions,
  b: ResolvedCharacterOptions,
): boolean {
  return (
    a.characterExpanded === b.characterExpanded &&
    a.slim === b.slim &&
    a.mode === b.mode &&
    a.transitionDuration === b.transitionDuration &&
    a.outerLayerDepth === b.outerLayerDepth &&
    a.allowZoom === b.allowZoom &&
    a.allowPan === b.allowPan &&
    a.allowRotate === b.allowRotate &&
    a.cameraPos[0] === b.cameraPos[0] &&
    a.cameraPos[1] === b.cameraPos[1] &&
    a.cameraPos[2] === b.cameraPos[2] &&
    a.orbitDampingFactor === b.orbitDampingFactor &&
    a.autoSpin === b.autoSpin &&
    a.spinSpeed === b.spinSpeed
  )
}

function resolvePixelRatio(dpr?: number | [number, number]): number {
  const deviceRatio =
    typeof window !== 'undefined' &&
    Number.isFinite(window.devicePixelRatio) &&
    window.devicePixelRatio > 0
      ? window.devicePixelRatio
      : 1

  if (Array.isArray(dpr)) {
    const min = Math.max(0.1, dpr[0])
    const max = Math.max(min, dpr[1])
    return Math.min(Math.max(deviceRatio, min), max)
  }
  if (typeof dpr === 'number' && Number.isFinite(dpr) && dpr > 0) {
    return dpr
  }
  return Math.min(deviceRatio, 2)
}

/**
 * Framework-agnostic 3D Minecraft skin viewer.
 *
 * Mounts a WebGL canvas into `container` and exposes imperative methods for
 * changing skins, options, and pixel ratio. Works in plain DOM apps; use the
 * `mc-skin3d/react` entry for the React wrapper.
 */
export class SkinViewer3D {
  readonly container: HTMLElement
  readonly renderer: THREE.WebGLRenderer
  readonly scene: THREE.Scene
  readonly camera: THREE.PerspectiveCamera
  readonly controls: OrbitControls

  private readonly root: THREE.Group
  private readonly partGroups = new Map<CharacterPartId, THREE.Group>()
  private readonly innerMaterial: SkinMaterial
  private readonly outerMaterial: SkinMaterial
  private readonly wireframeMaterial: THREE.MeshNormalMaterial
  private boxes: CharacterBox[] = []
  private boxMeshes: Array<{ mesh: THREE.Mesh; box: CharacterBox }> = []
  private options: ResolvedCharacterOptions
  private targets: Record<CharacterPartId, [number, number, number]>
  private readonly onLoad?: () => void
  private readonly onError?: (error: Error) => void

  private skinSource: string | null = null
  private loadController: AbortController | null = null
  private textureLayers: TextureLayer[] = []
  private transition: TextureTransition | null = null
  private hasTexture = false
  private positionsInitialized = false
  private popIn = { elapsedMs: 0, started: false }

  private interacting = false
  private visible = true
  private disposed = false
  private frameHandle: number | null = null
  private lastFrameTime = 0
  private resizeObserver: ResizeObserver | null = null
  private intersectionObserver: IntersectionObserver | null = null

  private readonly handleControlStart = () => {
    this.interacting = true
  }

  private readonly handleControlEnd = () => {
    this.interacting = false
  }

  private readonly tick = (now: number) => {
    this.frameHandle = null
    if (this.disposed || !this.visible) return

    const delta = Math.min(Math.max((now - this.lastFrameTime) / 1000, 0), 0.1)
    this.lastFrameTime = now
    this.update(delta)
    this.controls.update()
    this.renderer.render(this.scene, this.camera)
    this.frameHandle = requestAnimationFrame(this.tick)
  }

  constructor(container: HTMLElement, options: SkinViewer3DOptions = {}) {
    if (!container) {
      throw new Error('SkinViewer3D requires a container element.')
    }

    this.container = container
    this.options = resolveCharacterOptions(options.characterOptions)
    this.targets = getPartTargetPositions({
      characterExpanded: this.options.characterExpanded,
      slim: this.options.slim,
    })
    this.onLoad = options.onLoad
    this.onError = options.onError

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setClearColor(0x000000, 0)
    this.renderer.domElement.style.display = 'block'
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.renderer.domElement.style.touchAction = 'none'
    container.appendChild(this.renderer.domElement)

    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1000)
    this.camera.position.set(...this.options.cameraPos)
    this.camera.lookAt(0, 0, 0)

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enableDamping = true
    this.controls.target.set(0, 0, 0)
    this.controls.addEventListener('start', this.handleControlStart)
    this.controls.addEventListener('end', this.handleControlEnd)

    this.root = new THREE.Group()
    this.scene.add(this.root)

    for (const id of CHARACTER_PART_IDS) {
      const group = new THREE.Group()
      this.partGroups.set(id, group)
      this.root.add(group)
    }

    this.innerMaterial = createSkinMaterial({
      alphaCutoff: 0.01,
      transparent: true,
      name: 'SkinInnerMaterial',
    })
    this.outerMaterial = createSkinMaterial({
      alphaCutoff: 0.01,
      transparent: true,
      name: 'SkinOuterMaterial',
    })
    this.wireframeMaterial = new THREE.MeshNormalMaterial({ wireframe: true })

    this.applyControlsOptions(this.options)
    this.rebuildBoxes()
    this.root.visible = false

    this.setupObservers()
    this.setDpr(options.dpr)
    this.resize()
    this.startLoop()

    if (options.skin !== undefined) {
      this.setSkin(options.skin)
    }
  }

  get canvas(): HTMLCanvasElement {
    return this.renderer.domElement
  }

  getCharacterOptions(): ResolvedCharacterOptions {
    return {
      ...this.options,
      cameraPos: [...this.options.cameraPos],
    }
  }

  setCharacterOptions(options?: CharacterOptions): void {
    if (this.disposed) return
    const next = resolveCharacterOptions(options)
    if (areCharacterOptionsEqual(next, this.options)) return

    const previous = this.options
    this.options = next
    this.targets = getPartTargetPositions({
      characterExpanded: next.characterExpanded,
      slim: next.slim,
    })

    this.applyControlsOptions(next)

    const cameraMoved =
      previous.cameraPos[0] !== next.cameraPos[0] ||
      previous.cameraPos[1] !== next.cameraPos[1] ||
      previous.cameraPos[2] !== next.cameraPos[2]
    if (cameraMoved) {
      this.camera.position.set(...next.cameraPos)
      this.camera.lookAt(0, 0, 0)
      this.controls.update()
    }

    const geometryChanged =
      previous.slim !== next.slim ||
      previous.outerLayerDepth !== next.outerLayerDepth
    if (geometryChanged) {
      this.rebuildBoxes()
    } else if (previous.mode !== next.mode) {
      this.updateMeshMaterials()
    }
  }

  setDpr(dpr?: number | [number, number]): void {
    if (this.disposed) return
    const ratio = resolvePixelRatio(dpr)
    if (Math.abs(this.renderer.getPixelRatio() - ratio) < 0.0001) return
    this.renderer.setPixelRatio(ratio)
    this.resize()
  }

  setSkin(skin: string): void {
    if (this.disposed) return
    if (skin === this.skinSource) return
    this.skinSource = skin

    this.loadController?.abort()
    const controller = new AbortController()
    this.loadController = controller

    loadSkinTexture(skin, { signal: controller.signal })
      .then((texture) => {
        if (
          this.disposed ||
          this.loadController !== controller ||
          controller.signal.aborted
        ) {
          texture.dispose()
          return
        }
        this.loadController = null
        this.applyLoadedTexture(texture)
        this.onLoad?.()
      })
      .catch((error: unknown) => {
        if (
          this.disposed ||
          this.loadController !== controller ||
          isAbortError(error)
        ) {
          return
        }
        this.loadController = null
        const loadError =
          error instanceof Error ? error : new Error('Failed to load skin image.')
        this.onError?.(loadError)
      })
  }

  resize(): void {
    if (this.disposed) return
    const width = this.container.clientWidth
    const height = this.container.clientHeight
    if (width <= 0 || height <= 0) return

    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true

    this.loadController?.abort()
    this.loadController = null
    this.stopLoop()

    this.resizeObserver?.disconnect()
    this.resizeObserver = null
    this.intersectionObserver?.disconnect()
    this.intersectionObserver = null

    this.controls.removeEventListener('start', this.handleControlStart)
    this.controls.removeEventListener('end', this.handleControlEnd)
    this.controls.dispose()

    for (const box of this.boxes) box.geometry.dispose()
    this.boxes = []
    this.boxMeshes = []

    for (const layer of this.textureLayers) layer.texture.dispose()
    this.textureLayers = []
    this.transition = null

    this.innerMaterial.dispose()
    this.outerMaterial.dispose()
    this.wireframeMaterial.dispose()

    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }

  private applyControlsOptions(options: ResolvedCharacterOptions): void {
    this.controls.dampingFactor = options.orbitDampingFactor
    this.controls.enablePan = options.allowPan
    this.controls.enableZoom = options.allowZoom
    this.controls.enableRotate = options.allowRotate
  }

  private setupObservers(): void {
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize())
      this.resizeObserver.observe(this.container)
    }
    if (typeof IntersectionObserver !== 'undefined') {
      this.intersectionObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0]
          if (entry) this.setVisible(entry.isIntersecting)
        },
        { rootMargin: '160px 0px' },
      )
      this.intersectionObserver.observe(this.container)
    }
  }

  private setVisible(visible: boolean): void {
    if (this.visible === visible) return
    this.visible = visible
    if (visible) this.startLoop()
    else this.stopLoop()
  }

  private startLoop(): void {
    if (this.disposed || !this.visible || this.frameHandle !== null) return
    this.lastFrameTime = performance.now()
    this.frameHandle = requestAnimationFrame(this.tick)
  }

  private stopLoop(): void {
    if (this.frameHandle !== null) {
      cancelAnimationFrame(this.frameHandle)
      this.frameHandle = null
    }
  }

  private rebuildBoxes(): void {
    for (const { mesh } of this.boxMeshes) {
      mesh.removeFromParent()
    }
    for (const box of this.boxes) box.geometry.dispose()

    this.boxes = createCharacterBoxes({
      slim: this.options.slim,
      outerLayerDepth: this.options.outerLayerDepth,
    })
    this.boxMeshes = []

    for (const box of this.boxes) {
      const mesh = new THREE.Mesh(box.geometry, this.materialForBox(box))
      mesh.renderOrder = box.layer === 'outer' ? 1 : 0
      this.partGroups.get(box.partId)?.add(mesh)
      this.boxMeshes.push({ mesh, box })
    }
  }

  private updateMeshMaterials(): void {
    for (const { mesh, box } of this.boxMeshes) {
      mesh.material = this.materialForBox(box)
    }
  }

  private materialForBox(box: CharacterBox): THREE.Material {
    if (this.options.mode === 'wireframe') return this.wireframeMaterial
    return box.layer === 'outer' ? this.outerMaterial : this.innerMaterial
  }

  private applyLoadedTexture(texture: THREE.Texture): void {
    const existingLayers = this.textureLayers
    const duration = this.options.transitionDuration

    if (existingLayers.length === 0) {
      this.textureLayers = [{ texture, weight: 1 }]
      this.transition = null
      this.syncMaterials()
    } else if (duration <= 0) {
      for (const layer of existingLayers) layer.texture.dispose()
      this.textureLayers = [{ texture, weight: 1 }]
      this.transition = null
      this.syncMaterials()
    } else {
      // Keep every texture that is still contributing to the visible frame so
      // an interrupted crossfade continues from its current blend instead of
      // snapping back to one skin.
      let currentLayers = existingLayers.filter((layer) => {
        if (layer.weight <= 0.001) {
          layer.texture.dispose()
          return false
        }
        return true
      })

      if (currentLayers.length === 0) {
        this.textureLayers = [{ texture, weight: 1 }]
        this.transition = null
        this.syncMaterials()
      } else {
        const totalWeight =
          currentLayers.reduce((sum, layer) => sum + layer.weight, 0) || 1
        currentLayers = currentLayers.map((layer) => ({
          ...layer,
          weight: layer.weight / totalWeight,
        }))

        if (currentLayers.length >= MAX_TEXTURE_SLOTS) {
          let smallestIndex = 0
          for (let index = 1; index < currentLayers.length; index += 1) {
            if (
              currentLayers[index]!.weight <
              currentLayers[smallestIndex]!.weight
            ) {
              smallestIndex = index
            }
          }
          currentLayers[smallestIndex]!.texture.dispose()
          currentLayers.splice(smallestIndex, 1)
          const remainingWeight =
            currentLayers.reduce((sum, layer) => sum + layer.weight, 0) || 1
          currentLayers = currentLayers.map((layer) => ({
            ...layer,
            weight: layer.weight / remainingWeight,
          }))
        }

        currentLayers.push({ texture, weight: 0 })
        const targetIndex = currentLayers.length - 1
        this.textureLayers = currentLayers
        this.transition = {
          elapsedMs: 0,
          durationMs: duration,
          fromWeights: currentLayers.map((layer) => layer.weight),
          targetIndex,
        }
        this.syncMaterials()
      }
    }

    this.hasTexture = true
    this.root.visible = true
    if (!this.positionsInitialized) {
      for (const id of CHARACTER_PART_IDS) {
        const node = this.partGroups.get(id)
        if (!node) continue
        node.position.set(...this.targets[id])
      }
      this.positionsInitialized = true
      this.popIn = { elapsedMs: 0, started: false }
      this.root.scale.setScalar(0)
    }
  }

  private syncMaterials(): void {
    const layers = this.textureLayers
    if (layers.length === 0) return

    const fallback = layers[0]!.texture
    const textures: [THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture] = [
      layers[0]?.texture ?? fallback,
      layers[1]?.texture ?? fallback,
      layers[2]?.texture ?? fallback,
      layers[3]?.texture ?? fallback,
    ]
    const weights = [0, 1, 2, 3].map((index) => layers[index]?.weight ?? 0)

    for (const material of [this.innerMaterial, this.outerMaterial]) {
      material.uniforms.uTextureA.value = textures[0]
      material.uniforms.uTextureB.value = textures[1]
      material.uniforms.uTextureC.value = textures[2]
      material.uniforms.uTextureD.value = textures[3]
      material.uniforms.uWeights.value.set(
        weights[0]!,
        weights[1]!,
        weights[2]!,
        weights[3]!,
      )
    }
  }

  private update(dt: number): void {
    if (!this.hasTexture) return

    if (
      this.options.autoSpin &&
      !this.interacting &&
      this.options.spinSpeed !== 0
    ) {
      this.root.rotation.y += dt * this.options.spinSpeed
    }

    const popIn = this.popIn
    if (!popIn.started) {
      popIn.elapsedMs += dt * 1000
      if (popIn.elapsedMs >= 120) popIn.started = true
    }
    if (popIn.started) {
      const nextScale = THREE.MathUtils.damp(this.root.scale.x, 1, 10, dt)
      this.root.scale.setScalar(nextScale)
    }

    for (const id of CHARACTER_PART_IDS) {
      const node = this.partGroups.get(id)
      if (!node) continue
      const target = this.targets[id]
      node.position.x = THREE.MathUtils.damp(node.position.x, target[0], 9, dt)
      node.position.y = THREE.MathUtils.damp(node.position.y, target[1], 9, dt)
      node.position.z = THREE.MathUtils.damp(node.position.z, target[2], 9, dt)
    }

    const transition = this.transition
    if (transition) {
      transition.elapsedMs += dt * 1000
      const progress =
        transition.durationMs <= 0
          ? 1
          : Math.min(1, transition.elapsedMs / transition.durationMs)
      const eased = progress * progress * (3 - 2 * progress)

      const layers = this.textureLayers
      for (let index = 0; index < layers.length; index += 1) {
        const fromWeight = transition.fromWeights[index] ?? 0
        const targetWeight = index === transition.targetIndex ? 1 : 0
        layers[index]!.weight = fromWeight + (targetWeight - fromWeight) * eased
      }
      this.syncMaterials()

      if (progress >= 1) {
        const keepTexture = layers[transition.targetIndex]?.texture
        for (const layer of layers) {
          if (layer.texture !== keepTexture) layer.texture.dispose()
        }
        this.textureLayers = keepTexture
          ? [{ texture: keepTexture, weight: 1 }]
          : []
        this.transition = null
        this.syncMaterials()
      }
    }
  }
}

/**
 * Convenience factory for the framework-agnostic viewer.
 */
export function createSkinViewer(
  container: HTMLElement,
  options?: SkinViewer3DOptions,
): SkinViewer3D {
  return new SkinViewer3D(container, options)
}
