import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushSync, mount, unmount } from 'svelte'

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

import SkinViewer3D from '../src/svelte/SkinViewer3D.svelte'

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
  target?.remove()
  target = null
})

describe('SkinViewer3D Svelte wrapper', () => {
  it('mounts the core viewer, renders state, emits callbacks, and disposes', () => {
    const onLoad = vi.fn()
    const onError = vi.fn()
    const component = mount(SkinViewer3D, {
      target: target!,
      props: {
        skin: 'abc',
        width: 320,
        height: 240,
        className: 'custom-viewer',
        characterOptions: { slim: true },
        dpr: [1, 1.5],
        onLoad,
        onError,
      },
    })
    flushSync()

    const wrapper = target!.querySelector('[role="img"]') as HTMLElement
    expect(wrapper).toBeTruthy()
    expect(wrapper.style.width).toBe('320px')
    expect(wrapper.style.height).toBe('240px')
    expect(wrapper.className).toContain('custom-viewer')
    expect(wrapper.getAttribute('aria-busy')).toBe('true')
    expect(target!.querySelector('[role="status"]')?.textContent).toContain(
      'Loading skin',
    )

    const call = lastCall()
    expect(call).toBeDefined()
    expect(call![0]).toBeInstanceOf(HTMLElement)
    expect(call![1].skin).toBe('abc')
    expect(call![1].dpr).toEqual([1, 1.5])
    expect(call![1].characterOptions).toMatchObject({
      slim: true,
      mode: 'normal',
      autoSpin: true,
    })

    flushSync(() => call![1].onLoad?.())
    expect(onLoad).toHaveBeenCalledTimes(1)
    expect(target!.querySelector('[role="status"]')).toBeNull()
    expect(wrapper.getAttribute('aria-busy')).toBe('false')

    const error = new Error('Bad skin')
    flushSync(() => call![1].onError?.(error))
    expect(onError).toHaveBeenCalledWith(error)

    unmount(component)
    expect(mockViewer.dispose).toHaveBeenCalledTimes(1)
  })

  it('shows an error state when an initial load fails', () => {
    const onError = vi.fn()
    const component = mount(SkinViewer3D, {
      target: target!,
      props: { skin: 'bad', onError },
    })
    flushSync()

    const call = lastCall()
    flushSync(() => call![1].onError?.(new Error('Bad skin')))

    expect(onError).toHaveBeenCalledTimes(1)
    expect(target!.querySelector('[role="alert"]')?.textContent).toContain(
      'Bad skin',
    )
    expect(target!.querySelector('[role="status"]')).toBeNull()
    unmount(component)
  })

  it('handles WebGL initialization failures', () => {
    mockCreateSkinViewer.mockImplementationOnce(() => {
      throw new Error('No WebGL')
    })
    const onError = vi.fn()
    const component = mount(SkinViewer3D, {
      target: target!,
      props: { skin: 'abc', onError },
    })
    flushSync()

    expect(onError).toHaveBeenCalledTimes(1)
    expect(target!.querySelector('[role="alert"]')?.textContent).toContain(
      'No WebGL',
    )
    unmount(component)
  })

  it('forwards animation events and exposes trigger methods', () => {
    const onEvent = vi.fn()
    const component = mount(SkinViewer3D, {
      target: target!,
      props: { skin: 'abc', onEvent },
    })
    flushSync()

    const options = lastCall()![1]
    const event = { type: 'animationstart', animation: 'jump' }
    flushSync(() => options.onEvent?.(event))
    expect(onEvent).toHaveBeenCalledWith(event)

    const instance = component as unknown as {
      trigger: (event: string) => boolean
      playAnimation: (animation: string) => void
    }
    expect(instance.trigger('jump')).toBe(true)
    expect(mockViewer.trigger).toHaveBeenCalledWith('jump')
    instance.playAnimation('wave')
    expect(mockViewer.playAnimation).toHaveBeenCalledWith('wave')
    unmount(component)
  })

  it('supports the base64 alias and prefers skin', () => {
    const first = mount(SkinViewer3D, {
      target: target!,
      props: { base64: 'fallback' },
    })
    flushSync()
    expect(lastCall()?.[1].skin).toBe('fallback')
    unmount(first)

    const second = mount(SkinViewer3D, {
      target: target!,
      props: { skin: 'primary', base64: 'fallback' },
    })
    flushSync()
    expect(lastCall()?.[1].skin).toBe('primary')
    unmount(second)
  })
})
