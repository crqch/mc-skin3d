import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import {
  SKIN_FRAGMENT_SHADER,
  SKIN_VERTEX_SHADER,
  createSkinMaterial,
} from '../src/lib/materials'

describe('createSkinMaterial', () => {
  it('creates a depth-writing shader material', () => {
    const material = createSkinMaterial({ alphaCutoff: 0.01, name: 'TestSkinMaterial' })

    expect(material).toBeInstanceOf(THREE.ShaderMaterial)
    expect(material.name).toBe('TestSkinMaterial')
    expect(material.transparent).toBe(false)
    expect(material.depthWrite).toBe(true)
    expect(material.depthTest).toBe(true)
    expect(material.toneMapped).toBe(false)
    expect(material.side).toBe(THREE.FrontSide)

    expect(material.uniforms.uTextureA?.value).toBeNull()
    expect(material.uniforms.uTextureB?.value).toBeNull()
    expect(material.uniforms.uTextureC?.value).toBeNull()
    expect(material.uniforms.uTextureD?.value).toBeNull()
    expect(material.uniforms.uWeights?.value.toArray()).toEqual([1, 0, 0, 0])
    expect(material.uniforms.uAlphaCutoff?.value).toBe(0.01)

    material.dispose()
  })

  it('supports depth-writing transparent layers for smooth alpha fades', () => {
    const material = createSkinMaterial({
      alphaCutoff: 0.01,
      transparent: true,
      name: 'TransparentMaterial',
    })

    expect(material.transparent).toBe(true)
    expect(material.depthWrite).toBe(true)
    material.dispose()
  })

  it('uses a multi-layer crossfading shader with color space output', () => {
    expect(SKIN_VERTEX_SHADER).toContain('vUv = uv')
    expect(SKIN_FRAGMENT_SHADER).toContain('uWeights')
    expect(SKIN_FRAGMENT_SHADER).toContain('uAlphaCutoff')
    expect(SKIN_FRAGMENT_SHADER).toContain('discard')
    expect(SKIN_FRAGMENT_SHADER).toContain('#include <colorspace_fragment>')
    expect(SKIN_FRAGMENT_SHADER).not.toContain('sin(time)')
  })
})
