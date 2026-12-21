import { END_LIMITS, shiftEnd, START_LIMITS, stepTime } from '@/client/components/BookingForm/time-options'
import { describe, expect, it } from 'vitest'

describe('stepTime', () => {
    it('moves by one 15-minute step within the limits', () => {
        expect(stepTime('10:00', 1, START_LIMITS)).toBe('10:15')
        expect(stepTime('10:00', -1, START_LIMITS)).toBe('09:45')
        expect(stepTime('09:00', -1, START_LIMITS)).toBe('09:00')
        expect(stepTime('17:45', 1, START_LIMITS)).toBe('17:45')
        expect(stepTime('18:00', 1, END_LIMITS)).toBe('18:00')
        expect(stepTime('09:15', -1, END_LIMITS)).toBe('09:15')
    })
})

describe('shiftEnd', () => {
    it('keeps the duration when the start moves, cut at 18:00', () => {
        expect(shiftEnd('10:00', '10:30', '11:00')).toBe('11:30')
        expect(shiftEnd('16:00', '17:30', '18:00')).toBe('18:00')
        expect(shiftEnd('12:00', '13:00', '11:00')).toBe('11:00')
    })
})
