import * as THREE from 'three'

const DATA_URL_PREFIX = /^data:image\//i
const REMOTE_OR_BLOB_URL = /^(https?:|blob:|\/\/)/i

/**
 * Converts a raw base64 skin string into a data URL while leaving data URLs
 * and remote URLs untouched.
 */
export function toSkinUrl(source: string): string {
  const trimmed = source.trim()
  if (DATA_URL_PREFIX.test(trimmed) || REMOTE_OR_BLOB_URL.test(trimmed)) {
    return trimmed
  }
  return `data:image/png;base64,${trimmed.replace(/\s+/g, '')}`
}

export function isValidSkinDimensions(width: number, height: number): boolean {
  return (
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width >= 64 &&
    width === height &&
    width % 64 === 0
  )
}

export class SkinLoadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SkinLoadError'
  }
}

function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('Skin loading was aborted', 'AbortError')
  }
  const error = new Error('Skin loading was aborted')
  error.name = 'AbortError'
  return error
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  )
}

export interface LoadSkinTextureOptions {
  signal?: AbortSignal
}

/**
 * Loads a Minecraft skin from raw base64, a data URL, or a URL and returns a
 * configured Three.js texture. Rejects with an `AbortError` when `signal` is
 * aborted, or a `SkinLoadError` for invalid images/dimensions.
 */
export function loadSkinTexture(
  source: string,
  { signal }: LoadSkinTextureOptions = {},
): Promise<THREE.Texture> {
  return new Promise<THREE.Texture>((resolve, reject) => {
    if (signal?.aborted) {
      reject(createAbortError())
      return
    }

    if (!source || source.trim() === '') {
      reject(new SkinLoadError('Skin source is empty.'))
      return
    }

    const url = toSkinUrl(source)

    const img = new Image()
    img.crossOrigin = 'anonymous'

    const cleanup = () => {
      img.onload = null
      img.onerror = null
      signal?.removeEventListener('abort', onAbort)
    }

    const onAbort = () => {
      cleanup()
      reject(createAbortError())
    }

    img.onload = () => {
      cleanup()
      const width = img.naturalWidth || img.width
      const height = img.naturalHeight || img.height

      if (!isValidSkinDimensions(width, height)) {
        reject(
          new SkinLoadError(
            `Invalid skin dimensions: ${width}x${height}. Expected a square image of 64x64 or larger (multiples of 64).`,
          ),
        )
        return
      }

      const texture = new THREE.Texture(img)
      texture.magFilter = THREE.NearestFilter
      texture.minFilter = THREE.NearestFilter
      texture.generateMipmaps = false
      texture.colorSpace = THREE.SRGBColorSpace
      texture.needsUpdate = true
      resolve(texture)
    }

    img.onerror = () => {
      cleanup()
      reject(new SkinLoadError('Failed to load skin image.'))
    }

    signal?.addEventListener('abort', onAbort, { once: true })
    img.src = url
  })
}
