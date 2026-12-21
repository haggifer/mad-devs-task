import { createBookingFormSchema, parseBookingInput, parseBookingPatch } from '@/shared/schemas'
import { RuleViolation, type LocalDateTime } from '@/shared/types'
import { describe, expect, it } from 'vitest'

const NOW: LocalDateTime = { date: '2026-12-21', minutes: 600 }

describe('parseBookingInput', () => {
    it('trims the title and drops it when empty', () => {
        expect(parseBookingInput({ date: '2026-12-22', start: '10:00', end: '11:00', title: '  Sync  ' })).toEqual({
            date: '2026-12-22',
            start: '10:00',
            end: '11:00',
            title: 'Sync',
        })
        expect(parseBookingInput({ date: '2026-12-22', start: '10:00', end: '11:00', title: '   ' })).toEqual({
            date: '2026-12-22',
            start: '10:00',
            end: '11:00',
        })
    })

    it('rejects missing fields and titles over 100 characters', () => {
        expect(parseBookingInput({ date: '2026-12-22', start: '10:00' })).toBeNull()
        expect(
            parseBookingInput({ date: '2026-12-22', start: '10:00', end: '11:00', title: 'x'.repeat(101) }),
        ).toBeNull()
    })
})

describe('parseBookingPatch', () => {
    it('accepts any subset of the fields', () => {
        expect(parseBookingPatch({ start: '12:00' })).toEqual({ start: '12:00' })
        expect(parseBookingPatch({ start: 12 })).toBeNull()
    })
})

describe('createBookingFormSchema', () => {
    it('reports rule violations on the fields they concern', () => {
        const schema = createBookingFormSchema({ now: NOW, bookings: [] })
        const result = schema.safeParse({ date: '2026-12-22', start: '10:00', end: '10:15', title: '' })

        expect(result.success).toBe(false)
        expect(result.error?.issues).toEqual([
            expect.objectContaining({ path: ['end'], message: RuleViolation.TooShort }),
        ])
    })

    it('reports a taken start and a taken end on their own fields', () => {
        const bookings = [{ id: 'a', date: '2026-12-22', start: '10:00', end: '12:00' }]
        const schema = createBookingFormSchema({ now: NOW, bookings })
        const result = schema.safeParse({ date: '2026-12-22', start: '10:30', end: '11:00', title: '' })

        expect(result.error?.issues).toEqual([
            expect.objectContaining({ path: ['start'], message: RuleViolation.StartOverlap }),
            expect.objectContaining({ path: ['end'], message: RuleViolation.EndOverlap }),
        ])
    })

    it('reports an end that has already passed on the end field', () => {
        const original = { id: 'a', date: '2026-12-21', start: '09:30', end: '11:00' }
        const schema = createBookingFormSchema({ now: NOW, bookings: [original], original })
        const result = schema.safeParse({ date: '2026-12-21', start: '09:30', end: '10:00', title: '' })

        expect(result.error?.issues).toEqual([
            expect.objectContaining({ path: ['end'], message: RuleViolation.EndInPast }),
        ])
    })

    it('accepts a valid booking', () => {
        const schema = createBookingFormSchema({ now: NOW, bookings: [] })

        expect(schema.safeParse({ date: '2026-12-22', start: '10:00', end: '11:00', title: '' }).success).toBe(true)
    })
})
