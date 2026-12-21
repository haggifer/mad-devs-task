import { getFirstFreeValues, getSlotValues, isSlotBookable } from '@/client/components/BookingPage/booking-defaults'
import type { LocalDateTime } from '@/shared/types'
import { describe, expect, it } from 'vitest'

const NOW: LocalDateTime = { date: '2026-12-23', minutes: 10 * 60 + 20 }

describe('isSlotBookable', () => {
    it('allows future working-day slots from the next step after now', () => {
        expect(isSlotBookable('2026-12-23', '10:30', NOW)).toBe(true)
        expect(isSlotBookable('2026-12-23', '10:15', NOW)).toBe(false)
        expect(isSlotBookable('2026-12-22', '12:00', NOW)).toBe(false)
        expect(isSlotBookable('2026-12-26', '12:00', NOW)).toBe(false)
        expect(isSlotBookable('2026-12-24', '09:00', NOW)).toBe(true)
    })

    it('stops at the last start that leaves the minimum duration before 18:00', () => {
        expect(isSlotBookable('2026-12-24', '17:30', NOW)).toBe(true)
        expect(isSlotBookable('2026-12-24', '17:45', NOW)).toBe(false)
    })
})

describe('getSlotValues', () => {
    it('proposes one hour, cut at the end of the working day', () => {
        expect(getSlotValues('2026-12-24', '10:00')).toEqual({
            date: '2026-12-24',
            start: '10:00',
            end: '11:00',
            title: '',
        })
        expect(getSlotValues('2026-12-24', '17:30')).toMatchObject({ start: '17:30', end: '18:00' })
    })
})

describe('getFirstFreeValues', () => {
    it('takes the first free hour from now, skipping busy and past time', () => {
        const bookings = [{ id: 'busy', date: '2026-12-23', start: '10:30', end: '18:00' }]

        expect(getFirstFreeValues(NOW, bookings)).toMatchObject({ date: '2026-12-24', start: '09:00', end: '10:00' })
    })
})
