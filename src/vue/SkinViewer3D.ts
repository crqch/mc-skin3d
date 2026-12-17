import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import type { CSSProperties, PropType, VNode } from 'vue'
import { createSkinViewer } from '../lib/SkinViewer3D'
import type { SkinViewer3D as SkinViewerInstance } from '../lib/SkinViewer3D'
import { resolveCharacterOptions } from '../lib/options'
import type {
  CharacterOptions,
  SkinAnimationName,
  SkinViewerEvent,
  SkinViewerEventListener,
} from '../lib/types'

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

function toCssSize(value: number | string | undefined, fallback: string): string {
  if (value === undefined) return fallback
  return typeof value === 'number' ? `${value}px` : value
}

function toError(error: unknown): Error {
  return error instanceof Error
    ? error
    : new Error('Unable to initialize the WebGL viewer.')
}

/**
 * Vue 3 wrapper around the framework-agnostic `SkinViewer3D` core.
 * Emits `load` after a skin loads and `error` when loading or WebGL init fails.
 */
export const SkinViewer3D = defineComponent({
  name: 'SkinViewer3D',
  inheritAttrs: false,
  props: {
    skin: { type: String, default: undefined },
    base64: { type: String, default: undefined },
    width: {
      type: [Number, String] as PropType<number | string>,
      default: 400,
    },
    height: {
      type: [Number, String] as PropType<number | string>,
      default: 500,
    },
    characterOptions: {
      type: Object as PropType<CharacterOptions>,
      default: undefined,
    },
    dpr: {
      type: [Number, Array] as PropType<number | [number, number]>,
      default: undefined,
    },
    ariaLabel: { type: String, default: '3D Minecraft skin viewer' },
    className: { type: String, default: undefined },
    style: {
      type: Object as PropType<CSSProperties>,
      default: undefined,
    },
    onEvent: {
      type: Function as PropType<SkinViewerEventListener>,
      default: undefined,
    },
  },
  emits: {
    load: () => true,
    error: (error: Error) => error instanceof Error,
    animationstart: (event: SkinViewerEvent) => Boolean(event),
    animationend: (event: SkinViewerEvent) => Boolean(event),
  },
  setup(props, { attrs, emit, expose }) {
    const mountRef = ref<HTMLDivElement | null>(null)
    const status = ref<'loading' | 'ready' | 'error'>('loading')
    const errorMessage = ref<string | null>(null)
    let viewer: SkinViewerInstance | null = null

    const source = computed(() => props.skin ?? props.base64 ?? '')
    const resolvedOptions = computed(() =>
      resolveCharacterOptions(props.characterOptions),
    )

    const handleLoad = () => {
      status.value = 'ready'
      errorMessage.value = null
      emit('load')
    }

    const handleError = (error: unknown) => {
      const err = toError(error)
      if (status.value === 'loading' || status.value === 'error') {
        status.value = 'error'
        errorMessage.value = err.message
      }
      emit('error', err)
    }

    const handleEvent = (event: SkinViewerEvent) => {
      props.onEvent?.(event)
      if (event.type === 'animationstart') emit('animationstart', event)
      if (event.type === 'animationend') emit('animationend', event)
    }

    onMounted(() => {
      const mount = mountRef.value
      if (!mount) return
      try {
        viewer = createSkinViewer(mount, {
          skin: source.value,
          characterOptions: resolvedOptions.value,
          dpr: props.dpr,
          onLoad: handleLoad,
          onError: handleError,
          onEvent: handleEvent,
        })
      } catch (error) {
        handleError(error)
      }
    })

    expose({
      trigger: (event: string) => viewer?.trigger(event) ?? false,
      playAnimation: (animation: SkinAnimationName) => {
        viewer?.playAnimation(animation)
      },
    })

    watch(source, (next) => {
      if (!viewer) return
      if (status.value === 'error') {
        status.value = 'loading'
        errorMessage.value = null
      }
      viewer.setSkin(next)
    })

    watch(resolvedOptions, (next) => {
      viewer?.setCharacterOptions(next)
    })

    watch(
      () => props.dpr,
      (next) => {
        viewer?.setDpr(next)
      },
    )

    onBeforeUnmount(() => {
      viewer?.dispose()
      viewer = null
    })

    return () => {
      const {
        class: attrsClass,
        style: attrsStyle,
        ...restAttrs
      } = attrs as Record<string, unknown>
      const wrapperStyle: CSSProperties = {
        position: 'relative',
        width: toCssSize(props.width, '400px'),
        height: toCssSize(props.height, '500px'),
        overflow: 'hidden',
        ...props.style,
      }

      const children: VNode[] = [
        h('div', {
          ref: mountRef,
          style: { position: 'absolute', inset: 0, touchAction: 'none' },
        }),
      ]
      if (status.value === 'loading') {
        children.push(
          h('div', { role: 'status', style: overlayStyle }, 'Loading skin…'),
        )
      }
      if (status.value === 'error') {
        children.push(
          h(
            'div',
            { role: 'alert', style: overlayStyle },
            errorMessage.value ?? 'Failed to load skin.',
          ),
        )
      }

      return h(
        'div',
        {
          ...restAttrs,
          class: [attrsClass, props.className],
          style: [wrapperStyle, attrsStyle],
          role: 'img',
          'aria-label': props.ariaLabel,
          'aria-busy': status.value === 'loading',
        },
        children,
      )
    }
  },
})

export default SkinViewer3D
