import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  SkinLoadError,
  isAbortError,
  isValidSkinDimensions,
  loadSkinTexture,
  toSkinUrl,
} from '../src/lib/texture'

class MockImage {
  static instances: MockImage[] = []
  crossOrigin: string | null = null
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  width = 64
  height = 64
  naturalWidth = 64
  naturalHeight = 64
  requestedSrc = ''

  constructor() {
    MockImage.instances.push(this)
  }

  set src(value: string) {
    this.requestedSrc = value
    queueMicrotask(() => {
      if (value.includes('broken')) {
        this.onerror?.()
      } else if (value.includes('invalid-size')) {
        this.naturalWidth = 64
        this.naturalHeight = 32
        this.width = 64
        this.height = 32
        this.onload?.()
      } else {
        this.onload?.()
      }
    })
  }

  get src(): string {
    return this.requestedSrc
  }
}

describe('skin source helpers', () => {
  it('normalizes raw base64, data URLs, and remote URLs', () => {
    expect(toSkinUrl(' abc ')).toBe('data:image/png;base64,abc')
    expect(toSkinUrl('ab\ncd')).toBe('data:image/png;base64,abcd')
    expect(toSkinUrl('data:image/png;base64,abc')).toBe('data:image/png;base64,abc')
    expect(toSkinUrl('https://example.com/skin.png')).toBe(
      'https://example.com/skin.png',
    )
    expect(toSkinUrl('//cdn.example.com/skin.png')).toBe('//cdn.example.com/skin.png')
  })

  it('validates square skin dimensions in multiples of 64', () => {
    expect(isValidSkinDimensions(64, 64)).toBe(true)
    expect(isValidSkinDimensions(128, 128)).toBe(true)
    expect(isValidSkinDimensions(64, 32)).toBe(false)
    expect(isValidSkinDimensions(32, 32)).toBe(false)
    expect(isValidSkinDimensions(65, 65)).toBe(false)
    expect(isValidSkinDimensions(Number.NaN, 64)).toBe(false)
  })
})

describe('loadSkinTexture', () => {
  beforeEach(() => {
    MockImage.instances = []
    vi.stubGlobal('Image', MockImage)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads a texture with pixel-art friendly settings', async () => {
    const texture = await loadSkinTexture('abc')

    expect(texture).toBeInstanceOf(THREE.Texture)
    expect(texture.magFilter).toBe(THREE.NearestFilter)
    expect(texture.minFilter).toBe(THREE.NearestFilter)
    expect(texture.generateMipmaps).toBe(false)
    expect(texture.colorSpace).toBe(THREE.SRGBColorSpace)

    const image = MockImage.instances[0]!
    expect(image.crossOrigin).toBe('anonymous')
    expect(image.requestedSrc).toBe('data:image/png;base64,abc')

    texture.dispose()
  })

  it('rejects invalid skin dimensions with a SkinLoadError', async () => {
    await expect(loadSkinTexture('invalid-size')).rejects.toBeInstanceOf(SkinLoadError)
    await expect(loadSkinTexture('invalid-size')).rejects.toThrow(/64x32/)
  })

  it('rejects image load failures', async () => {
    await expect(loadSkinTexture('broken')).rejects.toThrow(/Failed to load skin image/)
  })

  it('rejects an empty source', async () => {
    await expect(loadSkinTexture('   ')).rejects.toThrow(/empty/)
    expect(MockImage.instances).toHaveLength(0)
  })

  it('rejects with an AbortError when pre-aborted', async () => {
    const controller = new AbortController()
    controller.abort()

    try {
      await loadSkinTexture('abc', { signal: controller.signal })
      throw new Error('Expected loadSkinTexture to reject')
    } catch (error) {
      expect(isAbortError(error)).toBe(true)
      expect((error as Error).name).toBe('AbortError')
    }
  })

  it('cancels in-flight loads when aborted', async () => {
    const controller = new AbortController()
    const promise = loadSkinTexture('abc', { signal: controller.signal })
    controller.abort()

    await expect(promise).rejects.toSatisfy(isAbortError)
    expect(MockImage.instances[0]?.onload).toBeNull()
  })
})
