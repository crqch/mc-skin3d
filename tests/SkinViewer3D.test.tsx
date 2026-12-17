import { act, cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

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

import SkinViewer3D, { SkinViewer3D as NamedSkinViewer3D } from '../src/react/index'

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
})

afterEach(() => {
  cleanup()
})

describe('SkinViewer3D React wrapper', () => {
  it('is exported as both default and named export', () => {
    expect(SkinViewer3D).toBe(NamedSkinViewer3D)
  })

  it('renders a sized, accessible wrapper and creates the core viewer', () => {
    render(<SkinViewer3D skin="abc" />)

    const wrapper = screen.getByRole('img', { name: '3D Minecraft skin viewer' })
    expect(wrapper.style.width).toBe('400px')
    expect(wrapper.style.height).toBe('500px')
    expect(wrapper.style.position).toBe('relative')
    expect(wrapper.getAttribute('aria-busy')).toBe('true')
    expect(screen.getByRole('status').textContent).toContain('Loading skin')

    const call = lastCall()
    expect(call).toBeDefined()
    const [container, options] = call!
    expect(container).toBeInstanceOf(HTMLElement)
    expect(options.skin).toBe('abc')
    expect(options.dpr).toBeUndefined()
    expect(typeof options.onLoad).toBe('function')
    expect(typeof options.onError).toBe('function')
    expect(options.characterOptions).toMatchObject({
      slim: false,
      mode: 'normal',
      autoSpin: true,
      spinSpeed: 0.5,
      transitionDuration: 500,
    })
  })

  it('supports custom sizes, styles, className, and ariaLabel', () => {
    render(
      <SkinViewer3D
        base64="abc"
        width="60vw"
        height={320}
        className="my-viewer"
        style={{ border: '1px solid red' }}
        ariaLabel="Custom skin"
      />,
    )

    const wrapper = screen.getByRole('img', { name: 'Custom skin' })
    expect(wrapper.className).toBe('my-viewer')
    expect(wrapper.style.width).toBe('60vw')
    expect(wrapper.style.height).toBe('320px')
    expect(wrapper.style.border).toBe('1px solid red')
    expect(lastCall()?.[1].skin).toBe('abc')
  })

  it('prefers skin over the deprecated base64 alias', () => {
    render(<SkinViewer3D skin="primary" base64="fallback" />)
    expect(lastCall()?.[1].skin).toBe('primary')
  })

  it('resolves options and dpr before passing them to the core', () => {
    render(
      <SkinViewer3D
        skin="data:image/png;base64,abc"
        dpr={[1, 1.5]}
        characterOptions={{
          slim: true,
          mode: 'wireframe',
          outerLayerDepth: 1.5,
          cameraPos: [1, 2, 3],
        }}
      />,
    )

    const options = lastCall()?.[1]
    expect(options?.dpr).toEqual([1, 1.5])
    expect(options?.characterOptions).toMatchObject({
      slim: true,
      mode: 'wireframe',
      outerLayerDepth: 1.5,
      cameraPos: [1, 2, 3],
      autoSpin: true,
      spinSpeed: 0.5,
      transitionDuration: 500,
    })
  })

  it('clears the loading state and calls onLoad when the core loads', () => {
    const onLoad = vi.fn()
    render(<SkinViewer3D skin="abc" onLoad={onLoad} />)

    const options = lastCall()![1]
    act(() => options.onLoad?.())

    expect(onLoad).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('status')).toBeNull()
    expect(
      screen.getByRole('img', { name: '3D Minecraft skin viewer' }).getAttribute('aria-busy'),
    ).toBe('false')
  })

  it('shows an error state and calls onError when an initial load fails', () => {
    const onError = vi.fn()
    render(<SkinViewer3D skin="bad" onError={onError} />)

    const options = lastCall()![1]
    act(() => options.onError?.(new Error('Bad skin')))

    expect(onError).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alert').textContent).toContain('Bad skin')
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('handles WebGL initialization failures', () => {
    mockCreateSkinViewer.mockImplementationOnce(() => {
      throw new Error('No WebGL')
    })
    const onError = vi.fn()
    render(<SkinViewer3D skin="abc" onError={onError} />)

    expect(onError).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alert').textContent).toContain('No WebGL')
  })

  it('updates the existing viewer when props change and disposes on unmount', () => {
    const onLoad = vi.fn()
    const onLoadNext = vi.fn()
    const { rerender, unmount } = render(
      <SkinViewer3D
        skin="first"
        dpr={[1, 1.5]}
        characterOptions={{ slim: true }}
        onLoad={onLoad}
      />,
    )

    expect(mockCreateSkinViewer).toHaveBeenCalledTimes(1)
    mockViewer.setSkin.mockClear()
    mockViewer.setCharacterOptions.mockClear()
    mockViewer.setDpr.mockClear()

    rerender(
      <SkinViewer3D
        skin="second"
        dpr={1}
        characterOptions={{ slim: false, mode: 'wireframe' }}
        onLoad={onLoadNext}
      />,
    )

    expect(mockCreateSkinViewer).toHaveBeenCalledTimes(1)
    expect(mockViewer.setSkin).toHaveBeenCalledWith('second')
    expect(mockViewer.setCharacterOptions).toHaveBeenCalledWith(
      expect.objectContaining({ slim: false, mode: 'wireframe' }),
    )
    expect(mockViewer.setDpr).toHaveBeenCalledWith(1)

    const options = lastCall()![1]
    act(() => options.onLoad?.())
    expect(onLoadNext).toHaveBeenCalledTimes(1)
    expect(onLoad).not.toHaveBeenCalled()

    unmount()
    expect(mockViewer.dispose).toHaveBeenCalledTimes(1)
  })

  it('forwards animation events and exposes the imperative handle', () => {
    const ref = createRef<
      import('../src/react/index').SkinViewerHandle
    >()
    const onEvent = vi.fn()
    render(<SkinViewer3D ref={ref} skin="abc" onEvent={onEvent} />)

    const options = lastCall()![1]
    const event = { type: 'animationstart', animation: 'jump' }
    act(() => options.onEvent?.(event))
    expect(onEvent).toHaveBeenCalledWith(event)

    expect(ref.current?.trigger('jump')).toBe(true)
    expect(mockViewer.trigger).toHaveBeenCalledWith('jump')
    ref.current?.playAnimation('wave')
    expect(mockViewer.playAnimation).toHaveBeenCalledWith('wave')
  })
})
