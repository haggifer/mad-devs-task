import {
    CalendarEventKind,
    getCalendarEvents,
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
        const events = getCalendarEvents({ range: RANGE, bookings: [], now: NOW, isLoading: false, savingIds: [] })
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

    it('shows loading on working days only', () => {
        const events = getCalendarEvents({ range: RANGE, bookings: [], now: NOW, isLoading: true, savingIds: [] })

        expect(byKind(events, CalendarEventKind.Loading)).toHaveLength(5)
    })

    it('makes finished and saving bookings not draggable', () => {
        const bookings: Booking[] = [
            { id: 'done', date: '2026-12-22', start: '10:00', end: '11:00' },
            { id: 'saving', date: '2026-12-24', start: '10:00', end: '11:00', title: 'Sync' },
            { id: 'free', date: '2026-12-24', start: '12:00', end: '13:00' },
        ]
        const events = byKind(
            getCalendarEvents({ range: RANGE, bookings, now: NOW, isLoading: false, savingIds: ['saving'] }),
            CalendarEventKind.Booking,
        )

        expect(events.map((event) => [event.id, event.startEditable, event.title])).toEqual([
            ['done', false, 'Без названия'],
            ['saving', false, 'Sync'],
            ['free', true, 'Без названия'],
        ])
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
