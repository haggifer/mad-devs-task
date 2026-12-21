import {
    addDays,
    ceilToStep,
    getMonthRange,
    getMonthStart,
    getWeekStart,
    isDateString,
    isTimeString,
    isWeekend,
    listDates,
    toDateString,
    toLocalDateTime,
    toMinutes,
    toTime,
} from '@/shared/time'
import { describe, expect, it } from 'vitest'

describe('toMinutes and toTime', () => {
    it('converts HH:mm to minutes since midnight and back', () => {
        expect(toMinutes('09:00')).toBe(540)
        expect(toMinutes('17:45')).toBe(1065)
        expect(toTime(540)).toBe('09:00')
        expect(toTime(1065)).toBe('17:45')
        expect(toTime(5)).toBe('00:05')
    })
})

describe('isTimeString', () => {
    it.each(['00:00', '09:15', '23:59'])('accepts %s', (value) => {
        expect(isTimeString(value)).toBe(true)
    })

    it.each(['9:00', '24:00', '12:60', '12:5', 'noon', ''])('rejects %s', (value) => {
        expect(isTimeString(value)).toBe(false)
    })
})

describe('isDateString', () => {
    it.each(['2026-12-21', '2028-02-29'])('accepts %s', (value) => {
        expect(isDateString(value)).toBe(true)
    })

    it.each(['2026-02-30', '2026-13-01', '2026-1-01', '21.12.2026', ''])('rejects %s', (value) => {
        expect(isDateString(value)).toBe(false)
    })
})

describe('addDays', () => {
    it('crosses month and year boundaries', () => {
        expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
        expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
        expect(addDays('2026-12-21', 0)).toBe('2026-12-21')
    })
})

describe('getWeekStart', () => {
    it('returns the Monday of the same week', () => {
        expect(getWeekStart('2026-12-21')).toBe('2026-12-21')
        expect(getWeekStart('2026-12-27')).toBe('2026-12-21')
        expect(getWeekStart('2027-01-01')).toBe('2026-12-28')
    })
})

describe('isWeekend', () => {
    it('is true for Saturday and Sunday only', () => {
        expect(isWeekend('2026-12-19')).toBe(true)
        expect(isWeekend('2026-12-20')).toBe(true)
        expect(isWeekend('2026-12-21')).toBe(false)
        expect(isWeekend('2026-12-25')).toBe(false)
    })
})

describe('toDateString and toLocalDateTime', () => {
    it('reads the local calendar date and minutes, seconds included', () => {
        const now = new Date(2026, 11, 21, 10, 7, 30)

        expect(toDateString(now)).toBe('2026-12-21')
        expect(toLocalDateTime(now)).toEqual({ date: '2026-12-21', minutes: 607.5 })
    })
})

describe('ceilToStep', () => {
    it('rounds up to the next 15-minute step and keeps exact steps', () => {
        expect(ceilToStep(600)).toBe(600)
        expect(ceilToStep(600.5)).toBe(615)
        expect(ceilToStep(607)).toBe(615)
    })
})

describe('listDates', () => {
    it('lists every date of the range, both ends included', () => {
        expect(listDates({ from: '2026-12-30', to: '2027-01-02' })).toEqual([
            '2026-12-30',
            '2026-12-31',
            '2027-01-01',
            '2027-01-02',
        ])
    })
})

describe('getMonthStart', () => {
    it('returns the first day of the month, moved by whole months', () => {
        expect(getMonthStart('2026-12-21')).toBe('2026-12-01')
        expect(getMonthStart('2026-12-21', 1)).toBe('2027-01-01')
        expect(getMonthStart('2026-01-31', -1)).toBe('2025-12-01')
    })
})

describe('getMonthRange', () => {
    it('covers the month with whole Monday-to-Sunday weeks', () => {
        expect(getMonthRange('2026-12-21')).toEqual({ from: '2026-11-30', to: '2027-01-03' })
    })

    it('starts on the 1st when the month starts on Monday', () => {
        expect(getMonthRange('2026-06-15')).toEqual({ from: '2026-06-01', to: '2026-07-05' })
    })

    it('stays within the month for years before 100', () => {
        expect(getMonthRange('0050-01-15')).toEqual({ from: '0049-12-27', to: '0050-02-06' })
        expect(getMonthStart('0050-01-15', 1)).toBe('0050-02-01')
    })

    it('ends on the last day when the month ends on Sunday', () => {
        expect(getMonthRange('2026-05-10')).toEqual({ from: '2026-04-27', to: '2026-05-31' })
    })
})
