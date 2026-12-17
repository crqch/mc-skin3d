import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  renderers: [] as Array<Record<string, unknown>>,
  controls: [] as Array<Record<string, unknown>>,
  failNextRenderer: false,
}))

vi.mock('three', async (importOriginal) => {
  const actual = await importOriginal<typeof import('three')>()

  class MockWebGLRenderer {
    domElement = document.createElement('canvas')
    pixelRatio = 1
    size = { width: 0, height: 0 }
    setClearColor = vi.fn()
    setSize = vi.fn((width: number, height: number) => {
      this.size = { width, height }
    })
    setPixelRatio = vi.fn((ratio: number) => {
      this.pixelRatio = ratio
    })
    getPixelRatio = vi.fn(() => this.pixelRatio)
    render = vi.fn()
    dispose = vi.fn()
    forceContextLoss = vi.fn()

    constructor() {
      if (hoisted.failNextRenderer) {
        hoisted.failNextRenderer = false
        throw new Error('WebGL unavailable')
      }
      hoisted.renderers.push(this as unknown as Record<string, unknown>)
    }
  }

  return {
    ...actual,
    WebGLRenderer: MockWebGLRenderer,
  }
})

vi.mock('three/addons/controls/OrbitControls.js', () => {
  class MockOrbitControls {
    target = { set: vi.fn() }
    dampingFactor = 0
    enableDamping = false
    enablePan = true
    enableZoom = true
    enableRotate = true
    update = vi.fn()
    dispose = vi.fn()
    addEventListener = vi.fn()
    removeEventListener = vi.fn()

    constructor() {
      hoisted.controls.push(this as unknown as Record<string, unknown>)
    }
  }

  return { OrbitControls: MockOrbitControls }
})

class MockImage {
  crossOrigin: string | null = null
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  width = 64
  height = 64
  naturalWidth = 64
  naturalHeight = 64
  requestedSrc = ''

  set src(value: string) {
    this.requestedSrc = value
    queueMicrotask(() => {
      if (value.includes('broken')) this.onerror?.()
      else this.onload?.()
    })
  }

  get src(): string {
    return this.requestedSrc
  }
}

import { createSkinViewer, SkinViewer3D } from '../src/lib/index'

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

function makeContainer(width = 400, height = 500) {
  const container = document.createElement('div')
  Object.defineProperty(container, 'clientWidth', { value: width, configurable: true })
  Object.defineProperty(container, 'clientHeight', { value: height, configurable: true })
  return container
}

beforeEach(() => {
  hoisted.renderers = []
  hoisted.controls = []
  hoisted.failNextRenderer = false
  vi.stubGlobal('Image', MockImage)
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn(() => 1 as unknown as number),
  )
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('framework-agnostic SkinViewer3D core', () => {
  it('mounts a canvas into the container, sizes the renderer, and loads a skin', async () => {
    const container = makeContainer()
    const onLoad = vi.fn()

    const viewer = createSkinViewer(container, {
      skin: 'abc',
      dpr: 2,
      characterOptions: { slim: true },
      onLoad,
    })

    expect(viewer).toBeInstanceOf(SkinViewer3D)
    expect(container.querySelector('canvas')).toBe(viewer.canvas)
    expect(viewer.getCharacterOptions().slim).toBe(true)

    const renderer = hoisted.renderers[0] as {
      setPixelRatio: ReturnType<typeof vi.fn>
      setSize: ReturnType<typeof vi.fn>
    }
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(2)
    expect(renderer.setSize).toHaveBeenCalledWith(400, 500, false)

    await flush()
    expect(onLoad).toHaveBeenCalledTimes(1)

    viewer.dispose()
    expect(container.querySelector('canvas')).toBeNull()
  })

  it('loads a new skin and reports load errors without breaking the viewer', async () => {
    const container = makeContainer()
    const onLoad = vi.fn()
    const onError = vi.fn()

    const viewer = createSkinViewer(container, { onLoad, onError })

    viewer.setSkin('broken')
    await flush()
    expect(onError).toHaveBeenCalledWith(expect.any(Error))

    viewer.setSkin('good')
    await flush()
    expect(onLoad).toHaveBeenCalledTimes(1)

    viewer.dispose()
  })

  it('updates camera, options, dpr, and size imperatively', () => {
    const container = makeContainer(300, 600)
    const viewer = createSkinViewer(container)

    viewer.setCharacterOptions({
      slim: true,
      mode: 'wireframe',
      cameraPos: [10, 20, 30],
      allowPan: true,
    })
    expect(viewer.getCharacterOptions()).toMatchObject({
      slim: true,
      mode: 'wireframe',
      allowPan: true,
      cameraPos: [10, 20, 30],
    })
    expect(viewer.camera.position.toArray()).toEqual([10, 20, 30])

    const controls = hoisted.controls[0] as {
      enablePan: boolean
      update: ReturnType<typeof vi.fn>
    }
    expect(controls.enablePan).toBe(true)
    expect(controls.update).toHaveBeenCalled()

    viewer.setDpr(1.5)
    const renderer = hoisted.renderers[0] as {
      getPixelRatio: ReturnType<typeof vi.fn>
      setPixelRatio: ReturnType<typeof vi.fn>
      setSize: ReturnType<typeof vi.fn>
    }
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(1.5)

    Object.defineProperty(container, 'clientWidth', { value: 640, configurable: true })
    viewer.resize()
    expect(renderer.setSize).toHaveBeenLastCalledWith(640, 600, false)
    expect(viewer.camera.aspect).toBeCloseTo(640 / 600)

    viewer.dispose()
  })

  it('aborts pending loads and cleans up on dispose', async () => {
    const container = makeContainer()
    const onLoad = vi.fn()
    const viewer = createSkinViewer(container, { skin: 'abc', onLoad })

    viewer.dispose()
    await flush()

    expect(onLoad).not.toHaveBeenCalled()
    expect(container.querySelector('canvas')).toBeNull()
    viewer.dispose()
  })

  it('propagates WebGL initialization failures', () => {
    hoisted.failNextRenderer = true
    expect(() => createSkinViewer(makeContainer())).toThrow('WebGL unavailable')
  })
})
