<script>
  import { onMount, untrack } from 'svelte'
  import { createSkinViewer } from '../lib/SkinViewer3D'
  import { resolveCharacterOptions } from '../lib/options'

  const overlayStyle =
    'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:rgba(9,9,11,0.55);color:#e4e4e7;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;font-size:14px;text-align:center;pointer-events:none;'

  let {
    skin = undefined,
    base64 = undefined,
    width = 400,
    height = 500,
    characterOptions = undefined,
    dpr = undefined,
    ariaLabel = '3D Minecraft skin viewer',
    className = undefined,
    class: classProp = undefined,
    style = undefined,
    onLoad = undefined,
    onError = undefined,
    onEvent = undefined,
  } = $props()

  let status = $state('loading')
  let errorMessage = $state(null)
  let ready = $state(false)
  let mountRef
  let viewer = null

  const source = $derived(skin ?? base64 ?? '')
  const resolvedOptions = $derived(resolveCharacterOptions(characterOptions))
  const wrapperClass = $derived(
    [className, classProp].filter(Boolean).join(' ') || undefined,
  )
  const wrapperStyle = $derived(
    `position: relative; width: ${toCssSize(width, '400px')}; height: ${toCssSize(height, '500px')}; overflow: hidden;${style ? ` ${style}` : ''}`,
  )

  function toCssSize(value, fallback) {
    if (value === undefined) return fallback
    return typeof value === 'number' ? `${value}px` : value
  }

  function toError(error) {
    return error instanceof Error
      ? error
      : new Error('Unable to initialize the WebGL viewer.')
  }

  function handleError(error) {
    const err = toError(error)
    if (status === 'loading' || status === 'error') {
      status = 'error'
      errorMessage = err.message
    }
    onError?.(err)
  }

  onMount(() => {
    if (!mountRef) return
    try {
      viewer = createSkinViewer(mountRef, {
        skin: source,
        characterOptions: resolvedOptions,
        dpr,
        onLoad: () => {
          status = 'ready'
          errorMessage = null
          onLoad?.()
        },
        onError: handleError,
        onEvent: (event) => onEvent?.(event),
      })
    } catch (error) {
      handleError(error)
    }
    ready = true
    return () => {
      ready = false
      viewer?.dispose()
      viewer = null
    }
  })

  export function trigger(event) {
    return viewer?.trigger(event) ?? false
  }

  export function playAnimation(animation) {
    viewer?.playAnimation(animation)
  }

  $effect(() => {
    if (!ready || !viewer) return
    const nextSkin = source
    if (untrack(() => status) === 'error') {
      status = 'loading'
      errorMessage = null
    }
    viewer.setSkin(nextSkin)
  })

  $effect(() => {
    if (!ready || !viewer) return
    viewer.setCharacterOptions(resolvedOptions)
  })

  $effect(() => {
    if (!ready || !viewer) return
    viewer.setDpr(dpr)
  })
</script>

<div
  class={wrapperClass}
  style={wrapperStyle}
  role="img"
  aria-label={ariaLabel}
  aria-busy={status === 'loading'}
>
  <div
    bind:this={mountRef}
    style="position:absolute;inset:0;touch-action:none;"
  ></div>
  {#if status === 'loading'}
    <div role="status" style={overlayStyle}>Loading skin…</div>
  {/if}
  {#if status === 'error'}
    <div role="alert" style={overlayStyle}>
      {errorMessage ?? 'Failed to load skin.'}
    </div>
  {/if}
</div>
