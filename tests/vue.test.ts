import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref } from 'vue'
import type { App } from 'vue'

const { mockCreateSkinViewer, mockViewer } = vi.hoisted(() => {
  const viewer = {
    setSkin: vi.fn(),
    setCharacterOptions: vi.fn(),
    setDpr: vi.fn(),
    trigger: vi.fn(() => true),
    playAnimation: vi.fn(),
    dispose: vi.fn(),
  }
  return {
    mockCreateSkinViewer: vi.fn(() => viewer),
    mockViewer: viewer,
  }
})

vi.mock('../src/lib/SkinViewer3D', () => ({
  createSkinViewer: mockCreateSkinViewer,
}))

import { SkinViewer3D } from '../src/vue/index'
import type { CharacterOptions, SkinViewerHandle } from '../src/vue/index'

interface CapturedOptions {
  skin?: string
  characterOptions?: Record<string, unknown>
  dpr?: unknown
  onLoad?: () => void
  onError?: (error: Error) => void
  onEvent?: (event: { type: string; animation: string }) => void
}

function lastCall() {
  return mockCreateSkinViewer.mock.calls.at(-1) as
    | [HTMLElement, CapturedOptions]
    | undefined
}

let app: App | null = null
let target: HTMLDivElement | null = null

beforeEach(() => {
  mockViewer.setSkin.mockReset()
  mockViewer.setCharacterOptions.mockReset()
  mockViewer.setDpr.mockReset()
  mockViewer.trigger.mockReset()
  mockViewer.trigger.mockReturnValue(true)
  mockViewer.playAnimation.mockReset()
  mockViewer.dispose.mockReset()
  mockCreateSkinViewer.mockReset()
  mockCreateSkinViewer.mockImplementation(() => mockViewer)
  target = document.createElement('div')
  document.body.appendChild(target)
})

afterEach(() => {
  app?.unmount()
  app = null
  target?.remove()
  target = null
})

describe('SkinViewer3D Vue wrapper', () => {
  it('mounts the core viewer, emits events, updates props, and disposes', async () => {
    const onLoad = vi.fn()
    const onError = vi.fn()
    const skin = ref('first')
    const characterOptions = ref<CharacterOptions>({ slim: true })
    const dpr = ref<number | [number, number]>([1, 1.5])

    app = createApp({
      render: () =>
        h(SkinViewer3D, {
          skin: skin.value,
          width: 320,
          height: 240,
          characterOptions: characterOptions.value,
          dpr: dpr.value,
          class: 'from-parent',
          onLoad,
          onError,
        }),
    })
    app.mount(target!)

    const wrapper = target!.querySelector('[role="img"]') as HTMLElement
    expect(wrapper).toBeTruthy()
    expect(wrapper.style.width).toBe('320px')
    expect(wrapper.style.height).toBe('240px')
    expect(wrapper.className).toContain('from-parent')
    expect(wrapper.getAttribute('aria-busy')).toBe('true')
    expect(target!.querySelector('[role="status"]')?.textContent).toContain(
      'Loading skin',
    )

    const call = lastCall()
    expect(call).toBeDefined()
    expect(call![0]).toBeInstanceOf(HTMLElement)
    expect(call![1].skin).toBe('first')
    expect(call![1].dpr).toEqual([1, 1.5])
    expect(call![1].characterOptions).toMatchObject({
      slim: true,
      mode: 'normal',
      autoSpin: true,
    })

    call![1].onLoad?.()
    await nextTick()
    expect(onLoad).toHaveBeenCalledTimes(1)
    expect(target!.querySelector('[role="status"]')).toBeNull()
    expect(wrapper.getAttribute('aria-busy')).toBe('false')

    mockViewer.setSkin.mockClear()
    mockViewer.setCharacterOptions.mockClear()
    mockViewer.setDpr.mockClear()

    skin.value = 'second'
    characterOptions.value = { slim: false, mode: 'wireframe' }
    dpr.value = 1
    await nextTick()

    expect(mockViewer.setSkin).toHaveBeenCalledWith('second')
    expect(mockViewer.setCharacterOptions).toHaveBeenCalledWith(
      expect.objectContaining({ slim: false, mode: 'wireframe' }),
    )
    expect(mockViewer.setDpr).toHaveBeenCalledWith(1)

    const error = new Error('Bad skin')
    call![1].onError?.(error)
    await nextTick()
    expect(onError).toHaveBeenCalledWith(error)

    app.unmount()
    app = null
    expect(mockViewer.dispose).toHaveBeenCalledTimes(1)
  })

  it('shows an error state when an initial load fails', async () => {
    const onError = vi.fn()
    app = createApp({
      render: () => h(SkinViewer3D, { skin: 'bad', onError }),
    })
    app.mount(target!)

    const call = lastCall()
    call![1].onError?.(new Error('Bad skin'))
    await nextTick()

    expect(onError).toHaveBeenCalledTimes(1)
    expect(target!.querySelector('[role="alert"]')?.textContent).toContain(
      'Bad skin',
    )
    expect(target!.querySelector('[role="status"]')).toBeNull()
  })

  it('handles WebGL initialization failures', async () => {
    mockCreateSkinViewer.mockImplementationOnce(() => {
      throw new Error('No WebGL')
    })
    const onError = vi.fn()
    app = createApp({
      render: () => h(SkinViewer3D, { skin: 'abc', onError }),
    })
    app.mount(target!)
    await nextTick()

    expect(onError).toHaveBeenCalledTimes(1)
    expect(target!.querySelector('[role="alert"]')?.textContent).toContain(
      'No WebGL',
    )
  })

  it('forwards animation events and exposes trigger methods', async () => {
    const onEvent = vi.fn()
    const onAnimationStart = vi.fn()
    const viewerRef = ref<SkinViewerHandle | null>(null)

    app = createApp({
      render: () =>
        h(SkinViewer3D, {
          ref: viewerRef,
          skin: 'abc',
          onEvent,
          onAnimationstart: onAnimationStart,
        }),
    })
    app.mount(target!)

    const options = lastCall()![1]
    const event = { type: 'animationstart', animation: 'jump' }
    options.onEvent?.(event)
    await nextTick()
    expect(onEvent).toHaveBeenCalledWith(event)
    expect(onAnimationStart).toHaveBeenCalledWith(event)

    expect(viewerRef.value?.trigger('jump')).toBe(true)
    expect(mockViewer.trigger).toHaveBeenCalledWith('jump')
    viewerRef.value?.playAnimation('wave')
    expect(mockViewer.playAnimation).toHaveBeenCalledWith('wave')
  })

  it('supports base64 alias and prefers skin', () => {
    app = createApp({
      render: () => h(SkinViewer3D, { base64: 'fallback' }),
    })
    app.mount(target!)
    expect(lastCall()?.[1].skin).toBe('fallback')

    app.unmount()
    const wrapper = createApp({
      render: () => h(SkinViewer3D, { skin: 'primary', base64: 'fallback' }),
    })
    wrapper.mount(target!)
    expect(lastCall()?.[1].skin).toBe('primary')
    app = wrapper
  })
})
