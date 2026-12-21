import { useNow } from '@/client/hooks/useNow'
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => vi.useRealTimers())

describe('useNow', () => {
    it('catches up as soon as the page becomes visible, without waiting for the next tick', () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })
        vi.setSystemTime(new Date(2026, 11, 21, 10, 0, 0))

        const { result } = renderHook(() => useNow())

        expect(result.current).toEqual({ date: '2026-12-21', minutes: 600 })

        vi.setSystemTime(new Date(2026, 11, 21, 10, 7, 30))
        act(() => {
            document.dispatchEvent(new Event('visibilitychange'))
        })

        expect(result.current).toEqual({ date: '2026-12-21', minutes: 607.5 })
    })
})
