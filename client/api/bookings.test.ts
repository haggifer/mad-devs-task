import { ApiError, ApiErrorKind } from '@/client/api/api-error'
import { createBooking, deleteBooking, getBookings, updateBooking } from '@/client/api/bookings'
import { useDemoStore } from '@/client/contexts/stores/demoStore'
import type { Booking } from '@/shared/types'
import { setupMockApi } from '@/test/mock-api'
import { http, HttpResponse } from 'msw/http'
import { afterEach, describe, expect, it } from 'vitest'

const SEED: Booking[] = [{ id: 'tue', date: '2026-12-22', start: '10:00', end: '11:00', title: 'Sync' }]
const server = setupMockApi({ seed: SEED, now: { date: '2026-12-21', minutes: 600 } })

const catchError = async (promise: Promise<unknown>) => {
    try {
        await promise
    } catch (error) {
        return error
    }

    throw new Error('Expected the request to fail')
}

afterEach(() => useDemoStore.setState({ isConflictForced: false }))

describe('booking resource functions', () => {
    it('load a date range', async () => {
        expect(await getBookings({ from: '2026-12-21', to: '2026-12-27' })).toEqual(SEED)
    })

    it('create, update and delete bookings', async () => {
        const created = await createBooking({ date: '2026-12-23', start: '09:00', end: '10:00' })
        const updated = await updateBooking('tue', { date: '2026-12-22', start: '11:00', end: '12:00', title: 'Sync' })
        await deleteBooking(created.id)

        expect(created.id).toBe('new-1')
        expect(updated.start).toBe('11:00')
        expect(await getBookings({ from: '2026-12-21', to: '2026-12-27' })).toEqual([updated])
    })

    it('turn a conflict into an ApiError with the suggested start', async () => {
        const error = await catchError(createBooking({ date: '2026-12-22', start: '10:30', end: '11:30' }))

        expect(error).toBeInstanceOf(ApiError)
        expect(error).toMatchObject({
            kind: ApiErrorKind.Conflict,
            status: 409,
            suggestion: { date: '2026-12-22', start: '11:00' },
        })
    })

    it('send the forced-conflict header while the demo switch is on', async () => {
        useDemoStore.setState({ isConflictForced: true })

        const error = await catchError(createBooking({ date: '2026-12-23', start: '12:00', end: '13:00' }))

        expect(error).toMatchObject({ kind: ApiErrorKind.Conflict })
    })

    it('report a missing booking as not found', async () => {
        const error = await catchError(deleteBooking('missing'))

        expect(error).toMatchObject({ kind: ApiErrorKind.NotFound, status: 404 })
    })

    it('report network failures and foreign error pages', async () => {
        server.use(http.get('/api/bookings', () => HttpResponse.error()))
        const networkError = await catchError(getBookings({ from: '2026-12-21', to: '2026-12-27' }))

        server.use(http.get('/api/bookings', () => new HttpResponse('<html>Bad gateway</html>', { status: 502 })))
        const gatewayError = await catchError(getBookings({ from: '2026-12-21', to: '2026-12-27' }))

        expect(networkError).toMatchObject({ kind: ApiErrorKind.Network, isTransient: true })
        expect(gatewayError).toMatchObject({ kind: ApiErrorKind.Unknown, status: 502, isTransient: true })
    })
})
