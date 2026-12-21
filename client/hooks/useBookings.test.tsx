import { ApiErrorKind } from '@/client/api/api-error'
import { useBookingMutations } from '@/client/hooks/useBookingMutations'
import { useBookings } from '@/client/hooks/useBookings'
import type { Booking } from '@/shared/types'
import { setupMockApi } from '@/test/mock-api'
import { renderHookWithProviders } from '@/test/render'
import { act, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw/http'
import { describe, expect, it } from 'vitest'

const RANGE = { from: '2026-11-30', to: '2027-01-03' }
const SEED: Booking[] = [{ id: 'tue', date: '2026-12-22', start: '10:00', end: '11:00' }]
const server = setupMockApi({ seed: SEED, now: { date: '2026-12-21', minutes: 600 } })

const useBookingsWithMutations = () => ({ query: useBookings(RANGE), mutations: useBookingMutations() })

describe('useBookings', () => {
    it('is loading until the range arrives', async () => {
        const { result } = renderHookWithProviders(() => useBookings(RANGE))

        expect(result.current.isLoading).toBe(true)
        await waitFor(() => expect(result.current.bookings).toEqual(SEED))
        expect(result.current.isLoading).toBe(false)
    })

    it('reports a failed first load as a load error', async () => {
        server.use(http.get('/api/bookings', () => HttpResponse.error()))

        const { result } = renderHookWithProviders(() => useBookings(RANGE))

        await waitFor(() => expect(result.current.loadError?.kind).toBe(ApiErrorKind.Network))
        expect(result.current.isLoading).toBe(false)
        expect(result.current.refreshError).toBeNull()
    })

    it('reloads the bookings after a change', async () => {
        const { result } = renderHookWithProviders(useBookingsWithMutations)

        await waitFor(() => expect(result.current.query.bookings).toHaveLength(1))
        await act(() =>
            result.current.mutations.createMutation.mutateAsync({ date: '2026-12-23', start: '09:00', end: '10:00' }),
        )

        await waitFor(() =>
            expect(result.current.query.bookings.map((booking) => booking.id)).toEqual(['tue', 'new-1']),
        )
    })

    it('reloads the bookings after a conflict', async () => {
        const { result } = renderHookWithProviders(useBookingsWithMutations)

        await waitFor(() => expect(result.current.query.bookings).toHaveLength(1))
        server.use(
            http.get('/api/bookings', () =>
                HttpResponse.json([...SEED, { id: 'other', date: '2026-12-23', start: '09:00', end: '10:00' }]),
            ),
        )
        await act(async () => {
            await result.current.mutations.createMutation
                .mutateAsync({ date: '2026-12-22', start: '10:30', end: '11:30' })
                .catch(() => undefined)
        })

        await waitFor(() =>
            expect(result.current.query.bookings.map((booking) => booking.id)).toEqual(['tue', 'other']),
        )
    })
})
