import { createBookingHandlers } from '@/mock-server/handlers'
import { createBookingRepository } from '@/mock-server/repository'
import { FORCE_CONFLICT_HEADER } from '@/shared/constants'
import { ApiErrorCode, RuleViolation, type Booking, type LocalDateTime } from '@/shared/types'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const NOW: LocalDateTime = { date: '2026-12-21', minutes: 10 * 60 + 7 }
const SEED: Booking[] = [
    { id: 'past', date: '2026-12-18', start: '10:00', end: '11:00' },
    { id: 'today-done', date: '2026-12-21', start: '09:00', end: '10:00' },
    { id: 'tue', date: '2026-12-22', start: '10:00', end: '11:00', title: 'Sync' },
    { id: 'tue-late', date: '2026-12-22', start: '16:00', end: '18:00' },
]

const server = setupServer()
let nextId = 0

const request = (path: string, init?: RequestInit) => fetch(`${location.origin}/api${path}`, init)

const send = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    request(path, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
    })

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterAll(() => server.close())

beforeEach(() => {
    nextId = 0
    const repository = createBookingRepository({
        storage: localStorage,
        createSeed: () => SEED,
        createId: () => `new-${++nextId}`,
    })
    server.use(...createBookingHandlers({ repository, getNow: () => NOW, random: () => 0, latencyMs: 0 }))
})

afterEach(() => server.resetHandlers())

describe('GET /api/bookings', () => {
    it('returns one date', async () => {
        const response = await request('/bookings?date=2026-12-22')

        expect(response.status).toBe(200)
        expect((await response.json()).map((b: Booking) => b.id)).toEqual(['tue', 'tue-late'])
    })

    it('returns a date range, both ends included', async () => {
        const response = await request('/bookings?from=2026-12-18&to=2026-12-21')

        expect((await response.json()).map((b: Booking) => b.id)).toEqual(['past', 'today-done'])
    })

    it.each(['', '?date=2026-13-01', '?from=2026-12-22', '?from=2026-12-22&to=2026-12-01'])(
        'rejects the query %s',
        async (query) => {
            const response = await request(`/bookings${query}`)

            expect(response.status).toBe(400)
            expect(await response.json()).toMatchObject({ code: ApiErrorCode.Validation })
        },
    )
})

describe('POST /api/bookings', () => {
    it('creates a valid booking', async () => {
        const response = await send('POST', '/bookings', { date: '2026-12-22', start: '11:00', end: '12:00' })
        const list = await request('/bookings?date=2026-12-22')

        expect(response.status).toBe(201)
        expect(await response.json()).toEqual({ id: 'new-1', date: '2026-12-22', start: '11:00', end: '12:00' })
        expect((await list.json()).map((b: Booking) => b.id)).toEqual(['tue', 'new-1', 'tue-late'])
    })

    it('answers an overlap with 409 and the earliest free start after the requested one', async () => {
        const response = await send('POST', '/bookings', { date: '2026-12-22', start: '10:30', end: '11:30' })

        expect(response.status).toBe(409)
        expect(await response.json()).toMatchObject({
            code: ApiErrorCode.Conflict,
            suggestion: { date: '2026-12-22', start: '11:00' },
        })
    })

    it('suggests the first free start of the next working day when no later start fits that day', async () => {
        const response = await send('POST', '/bookings', { date: '2026-12-22', start: '15:00', end: '17:00' })

        expect(await response.json()).toMatchObject({
            code: ApiErrorCode.Conflict,
            suggestion: { date: '2026-12-23', start: '09:00' },
        })
    })

    it('answers broken rules with 422 and the violations', async () => {
        const response = await send('POST', '/bookings', { date: '2026-12-26', start: '10:00', end: '10:15' })

        expect(response.status).toBe(422)
        expect(await response.json()).toMatchObject({
            code: ApiErrorCode.Validation,
            violations: [RuleViolation.TooShort, RuleViolation.Weekend],
        })
    })

    it.each([
        ['a missing field', { date: '2026-12-22' }],
        ['an impossible date', { date: '2026-13-01', start: '10:00', end: '11:00' }],
        ['an impossible time', { date: '2026-12-22', start: '25:00', end: '26:00' }],
    ])('answers a body with %s with 400', async (_, body) => {
        const response = await send('POST', '/bookings', body)

        expect(response.status).toBe(400)
    })

    it('rejects a valid booking as a conflict while the conflict is forced', async () => {
        const response = await send(
            'POST',
            '/bookings',
            { date: '2026-12-22', start: '12:00', end: '13:00' },
            { [FORCE_CONFLICT_HEADER]: '1' },
        )
        const body = await response.json()

        expect(response.status).toBe(409)
        expect(body.code).toBe(ApiErrorCode.Conflict)
        expect(body.suggestion).toEqual({ date: '2026-12-22', start: '09:00' })
    })
})

describe('PATCH /api/bookings/:id', () => {
    it('moves a booking over its own old time', async () => {
        const response = await send('PATCH', '/bookings/tue', { start: '10:30', end: '11:30' })

        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({
            id: 'tue',
            date: '2026-12-22',
            start: '10:30',
            end: '11:30',
            title: 'Sync',
        })
    })

    it('clears the title when an empty one is sent', async () => {
        const response = await send('PATCH', '/bookings/tue', { title: '  ' })

        expect(await response.json()).toEqual({ id: 'tue', date: '2026-12-22', start: '10:00', end: '11:00' })
    })

    it('answers a malformed time in an edit with 400', async () => {
        const response = await send('PATCH', '/bookings/tue', { start: '9:00' })

        expect(response.status).toBe(400)
    })

    it('answers an overlap with another booking with 409', async () => {
        const response = await send('PATCH', '/bookings/tue', { start: '15:30', end: '16:30' })

        expect(response.status).toBe(409)
    })

    it('answers a missing booking with 404', async () => {
        const response = await send('PATCH', '/bookings/missing', { start: '12:00' })

        expect(response.status).toBe(404)
        expect(await response.json()).toMatchObject({ code: ApiErrorCode.NotFound })
    })

    it('refuses to change a finished booking', async () => {
        const response = await send('PATCH', '/bookings/today-done', { title: 'Late' })

        expect(response.status).toBe(422)
        expect(await response.json()).toMatchObject({ violations: [RuleViolation.Finished] })
    })
})

describe('DELETE /api/bookings/:id', () => {
    it('deletes a booking', async () => {
        const response = await send('DELETE', '/bookings/tue')
        const list = await request('/bookings?date=2026-12-22')

        expect(response.status).toBe(204)
        expect((await list.json()).map((b: Booking) => b.id)).toEqual(['tue-late'])
    })

    it('answers a missing booking with 404', async () => {
        expect((await send('DELETE', '/bookings/missing')).status).toBe(404)
    })

    it('refuses to delete a finished booking', async () => {
        expect((await send('DELETE', '/bookings/past')).status).toBe(422)
    })
})
