import * as THREE from 'three'

export const SKIN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const SKIN_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTextureA;
  uniform sampler2D uTextureB;
  uniform sampler2D uTextureC;
  uniform sampler2D uTextureD;
  uniform vec4 uWeights;
  uniform float uAlphaCutoff;

  varying vec2 vUv;

  void main() {
    vec4 colorA = texture2D(uTextureA, vUv);
    vec4 colorB = texture2D(uTextureB, vUv);
    vec4 colorC = texture2D(uTextureC, vUv);
    vec4 colorD = texture2D(uTextureD, vUv);

    // Blend premultiplied colors so transparent pixels never darken edges
    // while multiple skins crossfade.
    float weightA = colorA.a * uWeights.x;
    float weightB = colorB.a * uWeights.y;
    float weightC = colorC.a * uWeights.z;
    float weightD = colorD.a * uWeights.w;
    float alpha = weightA + weightB + weightC + weightD;

    if (alpha < uAlphaCutoff) discard;

    vec3 rgb = alpha > 0.0
      ? (colorA.rgb * weightA + colorB.rgb * weightB + colorC.rgb * weightC + colorD.rgb * weightD) / alpha
      : vec3(0.0);

    gl_FragColor = vec4(rgb, alpha);
    #include <colorspace_fragment>
  }
`

export type SkinMaterial = THREE.ShaderMaterial & {
  uniforms: {
    uTextureA: { value: THREE.Texture | null }
    uTextureB: { value: THREE.Texture | null }
    uTextureC: { value: THREE.Texture | null }
    uTextureD: { value: THREE.Texture | null }
    uWeights: { value: THREE.Vector4 }
    uAlphaCutoff: { value: number }
  }
}

interface CreateSkinMaterialOptions {
  /** Pixels with alpha below this value are discarded. */
  alphaCutoff: number
  /** Enable blending for cutout layers while preserving depth writes. */
  transparent?: boolean
  name?: string
}

export function createSkinMaterial({
  alphaCutoff,
  transparent = false,
  name = 'SkinMaterial',
}: CreateSkinMaterialOptions): SkinMaterial {
  return new THREE.ShaderMaterial({
    name,
    uniforms: {
      uTextureA: { value: null },
      uTextureB: { value: null },
      uTextureC: { value: null },
      uTextureD: { value: null },
      uWeights: { value: new THREE.Vector4(1, 0, 0, 0) },
      uAlphaCutoff: { value: alphaCutoff },
    },
    vertexShader: SKIN_VERTEX_SHADER,
    fragmentShader: SKIN_FRAGMENT_SHADER,
    transparent,
    depthWrite: true,
    depthTest: true,
    toneMapped: false,
  }) as SkinMaterial
}
