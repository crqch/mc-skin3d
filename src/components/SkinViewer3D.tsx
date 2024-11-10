'use client'

import React, { useRef, useEffect, useState, useMemo } from 'react'
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import { animated, useSpring } from '@react-spring/three'
import { BufferAttribute, FrontSide, Vector2, ShaderMaterial } from "three"
import { useMotionValue } from 'framer-motion'

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  uniform sampler2D textureA;
  uniform sampler2D textureB;
  uniform float mixture;
  uniform float time;
  varying vec2 vUv;
  varying vec3 vPosition;

  // Simple noise function
  float noise(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
  }

  void main() {
    vec4 colorA = texture2D(textureA, vUv);
    vec4 colorB = texture2D(textureB, vUv);
    
    // Create a wave effect
    float wave = sin(vPosition.y * 10.0 + time * 5.0) * 0.5 + 0.5;
    
    // Create a noise effect
    float noiseValue = noise(vUv * 10.0 + time);
    
    // Combine wave and noise
    float effect = mix(wave, noiseValue, 0.5);
    
    // Use the effect to create a more interesting transition
    float transitionMix = smoothstep(effect - 0.1, effect + 0.1, mixture);
    
    // Mix colors with the transition effect
    vec4 finalColor = mix(colorA, colorB.a > 0.0 ? colorB : colorA, transitionMix);
    
    // Add a subtle color shift
    finalColor.rgb += vec3(sin(time), cos(time), sin(time * 0.5)) * 0.05 * mixture;
    
    gl_FragColor = finalColor;
  }
`

class BlendMaterial extends ShaderMaterial {
  constructor() {
    super({
      uniforms: {
        textureA: { value: null },
        textureB: { value: null },
        mixture: { value: 0 },
        time: { value: 0 },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
    })
  }
}

extend({ BlendMaterial })

export type CharacterOptions = {
  characterExpanded?: boolean
  slim?: boolean
  mode: "normal" | "wireframe",
  transitionDuration: number,
  width?: number,
  height?: number,
  outerLayerDepth?: number,
  allowZoom: boolean,
  allowPan: boolean,
  allowRotate: boolean,
  cameraPos: [number, number, number],
  orbitDampingFactor?: number,
  autoSpin: boolean,
  spinSpeed: number
}

const MinecraftCharacter = ({ base64, characterOptions = {
  transitionDuration: 1000,
  mode: "normal",
  allowZoom: true,
  allowRotate: true,
  allowPan: false,
  cameraPos: [0, 0, 50],
  autoSpin: true,
  spinSpeed: 0.15,
}, isDragging }: { base64: string, characterOptions: CharacterOptions, isDragging: boolean }) => {
  const [textureA, setTextureA] = useState<THREE.Texture | null>(null)
  const [textureB, setTextureB] = useState<THREE.Texture | null>(null)
  const meshRef = useRef<THREE.Group>(null)
  const isSlim = characterOptions?.slim ?? false;
  const spin = useMotionValue(0);

  const createBoxWithUV = (width: number, height: number, depth: number, u: number, v: number, textureWidth: number, textureHeight: number, increase: boolean = false) => {
    const toIncrease = characterOptions.outerLayerDepth ?? 1;
    const geometry = increase ? new THREE.BoxGeometry(width + toIncrease, height + toIncrease, depth + toIncrease) : new THREE.BoxGeometry(width, height, depth)
    const toFaceVertices = (x1: number, y1: number, x2: number, y2: number) => [
      new Vector2(x1 / textureWidth, 1.0 - y2 / textureHeight),
      new Vector2(x2 / textureWidth, 1.0 - y2 / textureHeight),
      new Vector2(x2 / textureWidth, 1.0 - y1 / textureHeight),
      new Vector2(x1 / textureWidth, 1.0 - y1 / textureHeight),
    ]

    const top = toFaceVertices(u + depth, v, u + width + depth, v + depth)
    const bottom = toFaceVertices(u + width + depth, v, u + width * 2 + depth, v + depth)
    const left = toFaceVertices(u, v + depth, u + depth, v + depth + height)
    const front = toFaceVertices(u + depth, v + depth, u + width + depth, v + depth + height)
    const right = toFaceVertices(u + width + depth, v + depth, u + width + depth * 2, v + height + depth)
    const back = toFaceVertices(u + width + depth * 2, v + depth, u + width * 2 + depth * 2, v + height + depth)

    const uvAttr = geometry.attributes.uv as BufferAttribute
    const uvRight = [right[3], right[2], right[0], right[1]]
    const uvLeft = [left[3], left[2], left[0], left[1]]
    const uvTop = [top[3], top[2], top[0], top[1]]
    const uvBottom = [bottom[0], bottom[1], bottom[3], bottom[2]]
    const uvFront = [front[3], front[2], front[0], front[1]]
    const uvBack = [back[3], back[2], back[0], back[1]]

    const newUVData = []

    for (const uvArray of [uvRight, uvLeft, uvTop, uvBottom, uvFront, uvBack]) {
      for (const uv of uvArray) {
        newUVData.push(uv.x, uv.y)
      }
    }

    uvAttr.set(new Float32Array(newUVData))
    uvAttr.needsUpdate = true
    return geometry
  }

  // Texture transition spring
  const { mixture } = useSpring({
    to: { mixture: 0 },
    from: { mixture: 1 },
    reset: true,
    config: { duration: characterOptions.transitionDuration || 500, easing: t => t * (2 - t) },
  })

  // Scale spring for initial pop-in effect
  const { scale } = useSpring({
    from: { scale: 0 },
    to: { scale: 1 },
    delay: 200,
    config: { mass: 1, tension: 280, friction: 20 }
  })

  useEffect(() => {
    const loadTexture = (base64: string) => {
      return new Promise<THREE.Texture>((resolve) => {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.src = `data:image/png;base64,${base64}`
        img.onload = () => {
          const canvas = document.createElement('canvas')
          canvas.width = img.width
          canvas.height = img.height
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(img, 0, 0)
            const texture = new THREE.Texture(canvas)
            texture.magFilter = THREE.NearestFilter
            texture.minFilter = THREE.NearestFilter
            texture.needsUpdate = true
            resolve(texture)
          }
        }
      })
    }

    loadTexture(base64).then((newTexture) => {
      setTextureA(newTexture)
      setTimeout(() => {
        setTextureB(newTexture)
      }, characterOptions.transitionDuration || 500)
    })
  }, [base64])

  const { headPosition, leftArmPosition, rightArmPosition, leftLegPosition, rightLegPosition } = useSpring({
    headPosition: characterOptions?.characterExpanded ? [0, 12.5, 0] : [0, 10, 0],
    leftArmPosition: characterOptions?.characterExpanded ? [-9, 0, 0] : [isSlim ? -5.5 : -6, 0, 0],
    rightArmPosition: characterOptions?.characterExpanded ? [9, 0, 0] : [isSlim ? 5.5 : 6, 0, 0],
    leftLegPosition: characterOptions?.characterExpanded ? [-2, -15, 0] : [-2, -12, 0],
    rightLegPosition: characterOptions?.characterExpanded ? [2, -15, 0] : [2, -12, 0],
    config: { mass: 1, tension: 280, friction: 60 }
  })

  const blendMaterial = useMemo(() => {
    return new BlendMaterial()
  }, [])

  useEffect(() => {
    if (textureA) blendMaterial.uniforms.textureA.value = textureA
    if (textureB) blendMaterial.uniforms.textureB.value = textureB
  }, [textureA, textureB, blendMaterial])

  useFrame((state) => {
    if(textureA !== textureB) blendMaterial.uniforms.mixture.value = mixture.get()
    blendMaterial.uniforms.time.value = state.clock.elapsedTime
    if (meshRef.current) {
      if ((characterOptions.autoSpin || false) && !isDragging) {
        meshRef.current.rotation.y = (spin.get() - state.clock.elapsedTime) * (characterOptions.spinSpeed || 0.1)
        spin.set(spin.get() + 0.1)
      }
    }
  })

  const wireframeMaterial = new THREE.MeshNormalMaterial({ wireframe: true })

  const createMesh = (geometry: THREE.BufferGeometry, position: any) => (
    <animated.mesh scale={scale} geometry={geometry} position={position} material={characterOptions.mode === "wireframe" ? wireframeMaterial : blendMaterial} />
  )

  return (
    <animated.group scale={scale} ref={meshRef}>
      {/* Head */}
      {createMesh(createBoxWithUV(8, 8, 8, 0, 0, 64, 64), headPosition)}
      {/* Body */}
      {createMesh(createBoxWithUV(8, 12, 4, 16, 16, 64, 64), [0, 0, 0])}
      {/* Right Arm */}
      {createMesh(createBoxWithUV(isSlim ? 3 : 4, 12, 4, 40, 16, 64, 64), rightArmPosition)}
      {/* Left Arm */}
      {createMesh(createBoxWithUV(isSlim ? 3 : 4, 12, 4, 32, 48, 64, 64), leftArmPosition)}
      {/* Right Leg */}
      {createMesh(createBoxWithUV(4, 12, 4, 0, 16, 64, 64), rightLegPosition)}
      {/* Left Leg */}
      {createMesh(createBoxWithUV(4, 12, 4, 16, 48, 64, 64), leftLegPosition)}
      {/* 2 layer */}
      {createMesh(createBoxWithUV(8, 8, 8, 32, 0, 64, 64, true), headPosition, true)}
      {createMesh(createBoxWithUV(8, 12, 4, 16, 32, 64, 64, true), [0, 0, 0], true)}
      {createMesh(createBoxWithUV(isSlim ? 3 : 4, 12, 4, 40, 32, 64, 64, true), rightArmPosition, true)}
      {createMesh(createBoxWithUV(isSlim ? 3 : 4, 12, 4, 48, 48, 64, 64, true), leftArmPosition, true)}
      {createMesh(createBoxWithUV(4, 12, 4, 0, 32, 64, 64, true), rightLegPosition, true)}
      {createMesh(createBoxWithUV(4, 12, 4, 0, 48, 64, 64, true), leftLegPosition, true)}
    </animated.group>
  )
}

export default function SkinViewer3D({
  className,
  base64,
  characterOptions
}: {
  className?: string
  base64: string,
  characterOptions?: CharacterOptions
}) {
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const onMouseUp = (e) => {
      setIsDragging(false);
    }

    window.addEventListener('mouseup', onMouseUp)

    return () => {
      window.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  return (
    <Canvas className={`w-[${characterOptions.width || 400}px] h-[${characterOptions.height || 500}px] ${className || ''}`} onMouseDown={(e) => {
      e.preventDefault() /* Disable dom selection when dragging */
      setIsDragging(true);
    }} onMouseUp={() => { setIsDragging(false) }}>
      <PerspectiveCamera makeDefault position={characterOptions.cameraPos || [0, 0, 50]} />
      <OrbitControls dampingFactor={characterOptions.orbitDampingFactor ?? 0.05} enablePan={characterOptions.allowPan ?? false} enableZoom={characterOptions.allowZoom ?? false} enableRotate={characterOptions.allowRotate ?? true} />
      <ambientLight intensity={1} />
      <directionalLight position={[5, 5, 5]} intensity={0.5} />
      <directionalLight position={[10, 5, 7]} intensity={0.5} />
      <directionalLight position={[-5, -5, -5]} intensity={0.5} />
      <MinecraftCharacter isDragging={isDragging} characterOptions={characterOptions} base64={base64} />
    </Canvas>
  )
}
