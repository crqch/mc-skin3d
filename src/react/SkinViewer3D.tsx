import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { CSSProperties } from 'react'
import { createSkinViewer } from '../lib/SkinViewer3D'
import type { SkinViewer3D as SkinViewerInstance } from '../lib/SkinViewer3D'
import { resolveCharacterOptions } from '../lib/options'
import type {
  SkinViewerEvent,
  SkinViewerHandle,
  SkinViewerStatusState,
} from '../lib/types'
import type { SkinViewer3DProps } from './types'

interface ViewerStatus {
  state: SkinViewerStatusState
  error: Error | null
}

function toCssSize(value: number | string | undefined, fallback: string): string {
  if (value === undefined) return fallback
  return typeof value === 'number' ? `${value}px` : value
}

const overlayStyle: CSSProperties = {
  position: 'absolute',
  inset: 0,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
  boxSizing: 'border-box',
  background: 'rgba(9, 9, 11, 0.55)',
  color: '#e4e4e7',
  fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
  fontSize: 14,
  textAlign: 'center',
  pointerEvents: 'none',
}

/**
 * React wrapper around the framework-agnostic `SkinViewer3D` core.
 */
const SkinViewer3D = forwardRef<SkinViewerHandle, SkinViewer3DProps>(
  function SkinViewer3D(props, ref) {
  const {
    className,
    style,
    width = 400,
    height = 500,
    characterOptions,
    dpr,
    ariaLabel = '3D Minecraft skin viewer',
    onLoad,
    onError,
    onEvent,
  } = props

  const skin = props.skin ?? props.base64 ?? ''
  const options = useMemo(
    () => resolveCharacterOptions(characterOptions),
    [characterOptions],
  )

  const [status, setStatus] = useState<ViewerStatus>({
    state: 'loading',
    error: null,
  })

  const wrapperRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<SkinViewerInstance | null>(null)
  const onLoadRef = useRef(onLoad)
  onLoadRef.current = onLoad
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent

  const handleEvent = useCallback((event: SkinViewerEvent) => {
    onEventRef.current?.(event)
  }, [])

  const handleLoad = useCallback(() => {
    setStatus((previous) =>
      previous.state === 'ready' && previous.error === null
        ? previous
        : { state: 'ready', error: null },
    )
    onLoadRef.current?.()
  }, [])

  const handleError = useCallback((error: Error) => {
    setStatus((previous) =>
      previous.state === 'loading' || previous.state === 'error'
        ? { state: 'error', error }
        : previous,
    )
    onErrorRef.current?.(error)
  }, [])

  // Create the imperative viewer once; subsequent prop changes call its
  // setters without recreating the WebGL context.
  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    let viewer: SkinViewerInstance | null = null
    try {
      viewer = createSkinViewer(mount, {
        skin,
        characterOptions: options,
        dpr,
        onLoad: handleLoad,
        onError: handleError,
        onEvent: handleEvent,
      })
    } catch (error) {
      const initError =
        error instanceof Error
          ? error
          : new Error('Unable to initialize the WebGL viewer.')
      setStatus({ state: 'error', error: initError })
      onErrorRef.current?.(initError)
      return
    }

    viewerRef.current = viewer
    return () => {
      viewerRef.current = null
      viewer?.dispose()
    }
    // Initial values are read once; update effects below handle later changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const viewer = viewerRef.current
    if (!viewer) return
    setStatus((previous) =>
      previous.state === 'error' ? { state: 'loading', error: null } : previous,
    )
    viewer.setSkin(skin)
  }, [skin])

  useEffect(() => {
    viewerRef.current?.setCharacterOptions(options)
  }, [options])

  useEffect(() => {
    viewerRef.current?.setDpr(dpr)
  }, [dpr])

  useImperativeHandle(
    ref,
    () => ({
      trigger: (event) => viewerRef.current?.trigger(event) ?? false,
      playAnimation: (animation) => {
        viewerRef.current?.playAnimation(animation)
      },
    }),
    [],
  )

  const wrapperStyle: CSSProperties = {
    position: 'relative',
    width: toCssSize(width, '400px'),
    height: toCssSize(height, '500px'),
    overflow: 'hidden',
    ...style,
  }

  return (
    <div
      ref={wrapperRef}
      className={className}
      style={wrapperStyle}
      role="img"
      aria-label={ariaLabel}
      aria-busy={status.state === 'loading'}
    >
      <div
        ref={mountRef}
        style={{ position: 'absolute', inset: 0, touchAction: 'none' }}
      />
      {status.state === 'loading' && (
        <div role="status" style={overlayStyle}>
          Loading skin…
        </div>
      )}
      {status.state === 'error' && (
        <div role="alert" style={overlayStyle}>
          {status.error?.message ?? 'Failed to load skin.'}
        </div>
      )}
    </div>
  )
  },
)

export default SkinViewer3D
export { SkinViewer3D }
export type {
  SkinViewer3DProps,
  CharacterOptions,
  ResolvedCharacterOptions,
  SkinAnimationName,
  SkinViewerEvent,
  SkinViewerEventListener,
  SkinViewerEventType,
  SkinViewerHandle,
  SkinViewerMode,
} from './types'
export type { SkinViewerShellProps } from './types'
