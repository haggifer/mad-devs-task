import {
    getAvailableStarts,
    getEarliestStartMinutes,
    getRuleViolations,
    isBookingFinished,
} from '@/shared/booking-rules'
import { RuleViolation, type Booking, type BookingInput, type LocalDateTime } from '@/shared/types'
import { describe, expect, it } from 'vitest'

const MONDAY = '2026-12-21'
const TUESDAY = '2026-12-22'
const SATURDAY = '2026-12-26'
const NOW: LocalDateTime = { date: MONDAY, minutes: 10 * 60 + 7 }

const createInput = (overrides: Partial<BookingInput> = {}): BookingInput => ({
    date: TUESDAY,
    start: '10:00',
    end: '11:00',
    ...overrides,
})

const createBooking = (overrides: Partial<Booking> = {}): Booking => ({
    id: 'existing',
    date: TUESDAY,
    start: '10:00',
    end: '11:00',
    ...overrides,
})

const check = (input: BookingInput, bookings: Booking[] = [], original?: Booking) =>
    getRuleViolations(input, { now: NOW, bookings, original })

describe('getRuleViolations', () => {
    it('accepts a valid booking', () => {
        expect(check(createInput())).toEqual([])
    })

    it('rejects malformed dates and times', () => {
        expect(check(createInput({ date: '2026-02-30' }))).toEqual([RuleViolation.InvalidFormat])
        expect(check(createInput({ start: '9:00' }))).toEqual([RuleViolation.InvalidFormat])
    })

    it('rejects times off the 15-minute step', () => {
        expect(check(createInput({ start: '10:05' }))).toContain(RuleViolation.OffStep)
    })

    it('keeps the booking inside the working day, bounds included', () => {
        expect(check(createInput({ start: '09:00', end: '10:00' }))).toEqual([])
        expect(check(createInput({ start: '17:00', end: '18:00' }))).toEqual([])
        expect(check(createInput({ start: '08:45', end: '09:45' }))).toContain(RuleViolation.OutsideWorkday)
        expect(check(createInput({ start: '17:30', end: '18:15' }))).toContain(RuleViolation.OutsideWorkday)
    })

    it('requires the start before the end', () => {
        expect(check(createInput({ start: '11:00', end: '11:00' }))).toContain(RuleViolation.StartNotBeforeEnd)
        expect(check(createInput({ start: '12:00', end: '11:00' }))).toContain(RuleViolation.StartNotBeforeEnd)
    })

    it('allows 30 minutes to 2 hours, bounds included', () => {
        expect(check(createInput({ start: '10:00', end: '10:30' }))).toEqual([])
        expect(check(createInput({ start: '10:00', end: '12:00' }))).toEqual([])
        expect(check(createInput({ start: '10:00', end: '10:15' }))).toContain(RuleViolation.TooShort)
        expect(check(createInput({ start: '10:00', end: '12:15' }))).toContain(RuleViolation.TooLong)
    })

    it('rejects weekends', () => {
        expect(check(createInput({ date: SATURDAY }))).toContain(RuleViolation.Weekend)
    })

    it('rejects past dates', () => {
        expect(check(createInput({ date: '2026-12-18' }))).toContain(RuleViolation.InPast)
    })

    it('starts today no earlier than the next step after now', () => {
        expect(check(createInput({ date: MONDAY, start: '10:15', end: '11:00' }))).toEqual([])
        expect(check(createInput({ date: MONDAY, start: '10:00', end: '11:00' }))).toContain(RuleViolation.InPast)
    })

    it('treats a step that has just begun as past', () => {
        const now = { date: MONDAY, minutes: 10 * 60 + 15 }

        expect(
            getRuleViolations(createInput({ date: MONDAY, start: '10:15', end: '11:00' }), { now, bookings: [] }),
        ).toEqual([RuleViolation.InPast])
    })

    it('treats touching bookings as no overlap', () => {
        const bookings = [createBooking({ start: '10:00', end: '11:00' })]

        expect(check(createInput({ start: '11:00', end: '12:00' }), bookings)).toEqual([])
        expect(check(createInput({ start: '09:00', end: '10:00' }), bookings)).toEqual([])
    })

    it('rejects overlapping bookings on the same date only', () => {
        const bookings = [createBooking({ start: '10:00', end: '11:00' })]

        expect(check(createInput({ date: '2026-12-23', start: '10:00', end: '11:00' }), bookings)).toEqual([])
    })

    it.each([
        ['10:45', '11:30', [RuleViolation.StartOverlap]],
        ['10:00', '11:30', [RuleViolation.StartOverlap]],
        ['09:30', '10:30', [RuleViolation.EndOverlap]],
        ['09:30', '11:30', [RuleViolation.EndOverlap]],
        ['10:15', '10:45', [RuleViolation.StartOverlap, RuleViolation.EndOverlap]],
    ])('reports which end of %s–%s is taken by 10:00–11:00', (start, end, violations) => {
        const bookings = [createBooking({ start: '10:00', end: '11:00' })]

        expect(check(createInput({ start, end }), bookings)).toEqual(violations)
    })

    it('reports both ends when each falls into a different booking', () => {
        const bookings = [
            createBooking({ id: 'a', start: '10:00', end: '11:00' }),
            createBooking({ id: 'b', start: '12:00', end: '13:00' }),
        ]

        expect(check(createInput({ start: '10:30', end: '12:30' }), bookings)).toEqual([
            RuleViolation.StartOverlap,
            RuleViolation.EndOverlap,
        ])
    })

    it('does not let an edited booking conflict with itself', () => {
        const original = createBooking({ start: '10:00', end: '11:00' })

        expect(check(createInput({ start: '10:30', end: '11:30' }), [original], original)).toEqual([])
    })

    it('rejects any change to a finished booking', () => {
        const original = createBooking({ date: MONDAY, start: '09:00', end: '10:00' })

        expect(check(createInput({ date: MONDAY, start: '09:00', end: '10:00', title: 'x' }), [], original)).toEqual([
            RuleViolation.Finished,
        ])
    })

    describe('a booking in progress', () => {
        const original = createBooking({ date: MONDAY, start: '09:30', end: '10:30' })

        it('keeps its started time while the end or title changes', () => {
            expect(check(createInput({ date: MONDAY, start: '09:30', end: '11:00' }), [original], original)).toEqual([])
            expect(
                check(createInput({ date: MONDAY, start: '09:30', end: '10:30', title: 'Renamed' }), [], original),
            ).toEqual([])
        })

        it('cannot end before the current time, which is reported on the end only', () => {
            expect(check(createInput({ date: MONDAY, start: '09:30', end: '10:00' }), [], original)).toEqual([
                RuleViolation.EndInPast,
            ])
        })

        it('can only move its start into the future', () => {
            expect(check(createInput({ date: MONDAY, start: '09:45', end: '10:45' }), [], original)).toContain(
                RuleViolation.InPast,
            )
            expect(check(createInput({ date: MONDAY, start: '11:00', end: '12:00' }), [], original)).toEqual([])
        })
    })
})

describe('getEarliestStartMinutes', () => {
    it('is the next step strictly after now, whatever the seconds', () => {
        expect(getEarliestStartMinutes({ date: MONDAY, minutes: 10 * 60 + 14 })).toBe(10 * 60 + 15)
        expect(getEarliestStartMinutes({ date: MONDAY, minutes: 10 * 60 + 14.99 })).toBe(10 * 60 + 15)
        expect(getEarliestStartMinutes({ date: MONDAY, minutes: 10 * 60 + 15 })).toBe(10 * 60 + 30)
        expect(getEarliestStartMinutes({ date: MONDAY, minutes: 10 * 60 + 15.5 })).toBe(10 * 60 + 30)
    })
})

describe('isBookingFinished', () => {
    it('is true once the end has passed', () => {
        expect(isBookingFinished(createBooking({ date: '2026-12-18' }), NOW)).toBe(true)
        expect(isBookingFinished(createBooking({ date: MONDAY, start: '09:00', end: '10:00' }), NOW)).toBe(true)
        expect(isBookingFinished(createBooking({ date: MONDAY, start: '09:30', end: '10:30' }), NOW)).toBe(false)
        expect(isBookingFinished(createBooking({ date: TUESDAY }), NOW)).toBe(false)
    })
})

describe('getAvailableStarts', () => {
    it('lists every start where a booking of the given length fits', () => {
        const bookings = [createBooking({ start: '09:00', end: '17:00' })]

        expect(getAvailableStarts(TUESDAY, 60, { now: NOW, bookings })).toEqual(['17:00'])
    })

    it('skips the past part of today and leaves out the excluded booking', () => {
        const bookings = [createBooking({ id: 'mine', date: MONDAY, start: '11:00', end: '18:00' })]

        expect(getAvailableStarts(MONDAY, 30, { now: NOW, bookings })).toEqual(['10:15', '10:30'])
        expect(getAvailableStarts(MONDAY, 480, { now: NOW, bookings })).toEqual([])
        expect(getAvailableStarts(MONDAY, 120, { now: NOW, bookings, excludeId: 'mine' })).toHaveLength(24)
    })
})
