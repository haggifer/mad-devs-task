import { generateSampleBookings } from '@/mock-server/seed'
import { getRuleViolations } from '@/shared/booking-rules'
import { addDays, getWeekStart, isWeekend, toMinutes } from '@/shared/time'
import type { Booking } from '@/shared/types'
import { describe, expect, it } from 'vitest'

const TODAY = '2026-12-21'
const LONG_AGO = { date: '2000-01-01', minutes: 0 }
const SEEDS = [1, 2, 3, 42, 1234]
const MIN_DAILY_MINUTES = 60
const MAX_DAILY_MINUTES = 120
const WEEKLY_DURATIONS = [30, 45, 60, 90, 120]
const MIN_DAYS_FOR_EVERY_DURATION = 3

const createSeededRandom = (seed: number) => {
    let state = seed

    return () => {
        state = (state * 1_103_515_245 + 12_345) % 2_147_483_648

        return state / 2_147_483_648
    }
}

const getLength = (booking: Booking) => toMinutes(booking.end) - toMinutes(booking.start)

const getWorkingDays = () =>
    Array.from({ length: 22 }, (_, index) => addDays(TODAY, index - 7)).filter((date) => !isWeekend(date))

const generate = (seed: number) => generateSampleBookings(TODAY, createSeededRandom(seed))

describe('generateSampleBookings', () => {
    it.each(SEEDS)('books 1 to 2 hours in 1 to 4 bookings on every working day in range (seed %i)', (seed) => {
        const byDate = Map.groupBy(generate(seed), (booking) => booking.date)

        expect([...byDate.keys()].sort()).toEqual(getWorkingDays())

        for (const dayBookings of byDate.values()) {
            const total = dayBookings.reduce((sum, booking) => sum + getLength(booking), 0)

            expect(dayBookings.length).toBeLessThanOrEqual(4)
            expect(total).toBeGreaterThanOrEqual(MIN_DAILY_MINUTES)
            expect(total).toBeLessThanOrEqual(MAX_DAILY_MINUTES)
        }
    })

    it.each(SEEDS)('keeps every booking valid and free of overlaps (seed %i)', (seed) => {
        const bookings = generate(seed)

        for (const booking of bookings) {
            const others = bookings.filter((other) => other.id !== booking.id)

            expect(getRuleViolations(booking, { now: LONG_AGO, bookings: others })).toEqual([])
        }
    })

    it.each(SEEDS)('has one or two 2-hour bookings and every length in each week (seed %i)', (seed) => {
        const bookings = generate(seed)
        const weeks = Map.groupBy(getWorkingDays(), getWeekStart)

        for (const [week, days] of weeks) {
            const lengths = bookings.filter((booking) => getWeekStart(booking.date) === week).map(getLength)
            const longCount = lengths.filter((length) => length === 120).length

            expect(longCount).toBeGreaterThanOrEqual(1)
            expect(longCount).toBeLessThanOrEqual(2)

            if (days.length >= MIN_DAYS_FOR_EVERY_DURATION) {
                expect(new Set(lengths)).toEqual(new Set(WEEKLY_DURATIONS))
            }
        }
    })

    it('gives every booking a unique id', () => {
        const bookings = generate(7)

        expect(new Set(bookings.map((booking) => booking.id)).size).toBe(bookings.length)
    })
})
