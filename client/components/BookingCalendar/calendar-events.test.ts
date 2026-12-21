import {
    CalendarEventKind,
    getCalendarEvents,
    getNowOffset,
    getTitleRows,
    hasRoomForTime,
    toBookingTimes,
    toCalendarDate,
} from '@/client/components/BookingCalendar/calendar-events'
import type { Booking, LocalDateTime } from '@/shared/types'
import type { Calendar } from '@event-calendar/react'
import { describe, expect, it } from 'vitest'

const NOW: LocalDateTime = { date: '2026-12-23', minutes: 10 * 60 + 20 }
const RANGE = { from: '2026-12-21', to: '2026-12-27' }

const getKind = (event: Calendar.EventInput) => event.extendedProps?.kind
const byKind = (events: Calendar.EventInput[], kind: CalendarEventKind) => events.filter((e) => getKind(e) === kind)

describe('getCalendarEvents', () => {
    it('marks past days, weekends and the passed part of today as unavailable', () => {
        const events = getCalendarEvents({ range: RANGE, bookings: [], now: NOW, savingIds: [] })
        const unavailable = byKind(events, CalendarEventKind.Unavailable)

        expect(unavailable.map((event) => event.id)).toEqual([
            'unavailable-2026-12-21',
            'unavailable-2026-12-22',
            'unavailable-2026-12-23',
            'unavailable-2026-12-26',
            'unavailable-2026-12-27',
        ])
        expect(unavailable[2].end).toEqual(toCalendarDate('2026-12-23', '10:20'))
    })

    it('adds clickable slots on bookable time only, from the next step today', () => {
        const events = getCalendarEvents({ range: RANGE, bookings: [], now: NOW, savingIds: [] })
        const slots = byKind(events, CalendarEventKind.Slots)

        expect(slots.map((event) => [event.id, event.start])).toEqual([
            ['slots-2026-12-23', toCalendarDate('2026-12-23', '10:30')],
            ['slots-2026-12-24', toCalendarDate('2026-12-24', '09:00')],
            ['slots-2026-12-25', toCalendarDate('2026-12-25', '09:00')],
        ])
        expect(slots[0].extendedProps).toMatchObject({ date: '2026-12-23', starts: expect.arrayContaining(['10:30']) })
        expect(slots[0].extendedProps?.starts).toHaveLength(29)
        expect((slots[0].extendedProps?.starts as string[]).at(-1)).toBe('17:30')
        expect(slots[0].end).toEqual(toCalendarDate('2026-12-23', '17:45'))
    })

    it('makes finished and saving bookings not draggable', () => {
        const bookings: Booking[] = [
            { id: 'done', date: '2026-12-22', start: '10:00', end: '11:00' },
            { id: 'saving', date: '2026-12-24', start: '10:00', end: '11:00', title: 'Sync' },
            { id: 'free', date: '2026-12-24', start: '12:00', end: '13:00' },
        ]
        const events = byKind(
            getCalendarEvents({ range: RANGE, bookings, now: NOW, savingIds: ['saving'] }),
            CalendarEventKind.Booking,
        )

        expect(events.map((event) => [event.id, event.startEditable, event.title])).toEqual([
            ['done', false, 'Без названия'],
            ['saving', false, 'Sync'],
            ['free', true, 'Без названия'],
        ])
    })
})

describe('getTitleRows', () => {
    it('fits as many title lines as the booking height leaves after the time line', () => {
        expect(getTitleRows(120, 40)).toBe(8)
        expect(getTitleRows(60, 40)).toBe(3)
        expect(getTitleRows(45, 22)).toBe(1)
    })

    it('gives short bookings one title line, under the time or alone', () => {
        expect(getTitleRows(30, 40)).toBe(1)
        expect(getTitleRows(30, 22)).toBe(1)
        expect(getTitleRows(45, 22)).toBe(1)
    })
})

describe('toBookingTimes', () => {
    it('reads the local date and clock times', () => {
        expect(toBookingTimes(new Date(2026, 11, 24, 9, 15), new Date(2026, 11, 24, 10, 45))).toEqual({
            date: '2026-12-24',
            start: '09:15',
            end: '10:45',
        })
    })
})

describe('hasRoomForTime', () => {
    it('shows the time only when it fits above one title line', () => {
        expect(hasRoomForTime(30, 22)).toBe(false)
        expect(hasRoomForTime(30, 35)).toBe(false)
        expect(hasRoomForTime(30, 36)).toBe(true)
        expect(hasRoomForTime(45, 22)).toBe(false)
        expect(hasRoomForTime(60, 22)).toBe(true)
    })
})

describe('getNowOffset', () => {
    it('places the current time within the working day, pinned to its edges outside it', () => {
        expect(getNowOffset(8 * 60)).toBe(0)
        expect(getNowOffset(9 * 60)).toBe(0)
        expect(getNowOffset(13 * 60 + 30)).toBe(0.5)
        expect(getNowOffset(18 * 60)).toBe(1)
        expect(getNowOffset(20 * 60)).toBe(1)
    })
})

describe('the current time line', () => {
    it('is drawn on today only, and only when today is shown', () => {
        const events = getCalendarEvents({ range: RANGE, bookings: [], now: NOW, savingIds: [] })
        const later = getCalendarEvents({
            range: { from: '2027-01-04', to: '2027-01-10' },
            bookings: [],
            now: NOW,
            savingIds: [],
        })

        expect(byKind(events, CalendarEventKind.Now).map((event) => event.id)).toEqual(['now-2026-12-23'])
        expect(byKind(later, CalendarEventKind.Now)).toEqual([])
    })
})
