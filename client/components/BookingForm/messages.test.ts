import { ApiError, ApiErrorKind } from '@/client/api/api-error'
import { getSaveErrorMessage, getSuggestionLabel } from '@/client/components/BookingForm/messages'
import { describe, expect, it } from 'vitest'

describe('getSaveErrorMessage', () => {
    it('names the date and start of the suggested time', () => {
        const error = new ApiError(ApiErrorKind.Conflict, 'taken', {
            suggestion: { date: '2026-12-28', start: '09:00' },
        })

        expect(getSaveErrorMessage(error)).toBe(
            'Это время уже занято. Ближайшее свободное начало — пн, 28 декабря, 09:00.',
        )
    })
})

describe('getSuggestionLabel', () => {
    it('shows only the start on the same date and adds the date on another one', () => {
        expect(getSuggestionLabel({ date: '2026-12-22', start: '11:00' }, '2026-12-22')).toBe('Перенести на 11:00')
        expect(getSuggestionLabel({ date: '2026-12-28', start: '09:00' }, '2026-12-25')).toBe(
            'Перенести на 28 декабря, 09:00',
        )
    })
})
