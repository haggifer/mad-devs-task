import { generateSampleBookings } from '@/mock-server/seed'
import { getRuleViolations } from '@/shared/booking-rules'
import { WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { addDays, isWeekend, toMinutes } from '@/shared/time'
import { describe, expect, it } from 'vitest'

const TODAY = '2026-12-21'
const LONG_AGO = { date: '2000-01-01', minutes: 0 }
const HALF_WORKDAY_MINUTES = (WORKDAY_END_MINUTES - WORKDAY_START_MINUTES) / 2

const createSeededRandom = (seed: number) => {
    let state = seed

    return () => {
        state = (state * 1_103_515_245 + 12_345) % 2_147_483_648

        return state / 2_147_483_648
    }
}

const groupByDate = (bookings: ReturnType<typeof generateSampleBookings>) =>
    Map.groupBy(bookings, (booking) => booking.date)

describe('generateSampleBookings', () => {
    it.each([1, 2, 3, 42])(
        'gives working days from a week before to two weeks after 0-2 bookings, about one a day (seed %i)',
        (seed) => {
            const bookings = generateSampleBookings(TODAY, createSeededRandom(seed))
            const byDate = groupByDate(bookings)
            const workingDays = Array.from({ length: 22 }, (_, i) => addDays(TODAY, i - 7)).filter(
                (date) => !isWeekend(date),
            )

            for (let offset = -7; offset <= 14; offset++) {
                const date = addDays(TODAY, offset)
                const count = byDate.get(date)?.length ?? 0

                expect(count).toBeLessThanOrEqual(isWeekend(date) ? 0 : 2)
            }

            expect(bookings.length).toBeGreaterThanOrEqual(workingDays.length * 0.5)
            expect(bookings.length).toBeLessThanOrEqual(workingDays.length * 1.5)

            expect([...byDate.keys()].every((date) => date >= addDays(TODAY, -7) && date <= addDays(TODAY, 14))).toBe(
                true,
            )
        },
    )

    it.each([1, 2, 3, 42])('keeps every day valid and at most half full (seed %i)', (seed) => {
        const bookings = generateSampleBookings(TODAY, createSeededRandom(seed))

        for (const [, dayBookings] of groupByDate(bookings)) {
            const total = dayBookings.reduce((sum, b) => sum + toMinutes(b.end) - toMinutes(b.start), 0)

            expect(total).toBeLessThanOrEqual(HALF_WORKDAY_MINUTES)

            for (const booking of dayBookings) {
                const others = dayBookings.filter((other) => other.id !== booking.id)

                expect(getRuleViolations(booking, { now: LONG_AGO, bookings: others })).toEqual([])
            }
        }
    })

    it('uses different lengths and unique ids', () => {
        const bookings = generateSampleBookings(TODAY, createSeededRandom(7))
        const lengths = new Set(bookings.map((b) => toMinutes(b.end) - toMinutes(b.start)))

        expect(lengths.size).toBeGreaterThan(1)
        expect(new Set(bookings.map((b) => b.id)).size).toBe(bookings.length)
    })
})
