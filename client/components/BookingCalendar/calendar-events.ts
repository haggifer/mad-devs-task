import { getEarliestStartMinutes, isBookingFinished } from '@/shared/booking-rules'
import { MIN_DURATION_MINUTES, TIME_STEP_MINUTES, WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { isWeekend, listDates, toDateString, toTime } from '@/shared/time'
import type { Booking, BookingInput, DateRange, LocalDateTime } from '@/shared/types'
import type { Calendar } from '@event-calendar/react'

export enum CalendarEventKind {
    Booking = 'booking',
    Unavailable = 'unavailable',
    Slots = 'slots',
    Now = 'now',
}

interface CalendarEventsInput {
    range: DateRange
    bookings: Booking[]
    now: LocalDateTime
    savingIds: string[]
}

export const UNTITLED_BOOKING = 'Без названия'
export const BOOKING_TEXT = {
    titleSize: 14,
    timeSize: 11,
    lineHeight: 1.2,
    gap: 2,
    padding: 4,
    slotMinutes: 30,
}

const TITLE_LINE_HEIGHT = BOOKING_TEXT.titleSize * BOOKING_TEXT.lineHeight
const TIME_BLOCK_HEIGHT = BOOKING_TEXT.timeSize * BOOKING_TEXT.lineHeight + BOOKING_TEXT.gap

const getContentHeight = (durationMinutes: number, slotHeight: number) =>
    (durationMinutes / BOOKING_TEXT.slotMinutes) * slotHeight - BOOKING_TEXT.padding

export const hasRoomForTime = (durationMinutes: number, slotHeight: number) =>
    getContentHeight(durationMinutes, slotHeight) >= TIME_BLOCK_HEIGHT + TITLE_LINE_HEIGHT

export const getTitleRows = (durationMinutes: number, slotHeight: number) => {
    const height = getContentHeight(durationMinutes, slotHeight)

    return hasRoomForTime(durationMinutes, slotHeight)
        ? Math.floor((height - TIME_BLOCK_HEIGHT) / TITLE_LINE_HEIGHT)
        : 1
}

const LAST_START_MINUTES = WORKDAY_END_MINUTES - MIN_DURATION_MINUTES
const WORKDAY_START = toTime(WORKDAY_START_MINUTES)
const WORKDAY_END = toTime(WORKDAY_END_MINUTES)

const pad = (value: number) => String(value).padStart(2, '0')

export const toCalendarDate = (date: string, time: string) => new Date(`${date}T${time}:00`)

export const toClockTime = (value: Date) => `${pad(value.getHours())}:${pad(value.getMinutes())}`

export const toBookingTimes = (start: Date, end: Date): Omit<BookingInput, 'title'> => ({
    date: toDateString(start),
    start: toClockTime(start),
    end: toClockTime(end),
})

export const getEventBooking = (event: Calendar.Event) =>
    event.extendedProps.kind === CalendarEventKind.Booking ? (event.extendedProps.booking as Booking) : null

const createBackgroundEvent = (
    kind: CalendarEventKind,
    date: string,
    start: string,
    end: string,
): Calendar.EventInput => ({
    id: `${kind}-${date}`,
    start: toCalendarDate(date, start),
    end: toCalendarDate(date, end),
    display: 'background',
    classNames: [`is-${kind}`],
    extendedProps: { kind },
})

const toBookingEvent = (booking: Booking, now: LocalDateTime, savingIds: string[]): Calendar.EventInput => {
    const isFinished = isBookingFinished(booking, now)
    const isSaving = savingIds.includes(booking.id)

    return {
        id: booking.id,
        start: toCalendarDate(booking.date, booking.start),
        end: toCalendarDate(booking.date, booking.end),
        title: booking.title ?? UNTITLED_BOOKING,
        startEditable: !isFinished && !isSaving,
        durationEditable: false,
        classNames: ['is-booking', ...(isFinished ? ['is-finished'] : []), ...(isSaving ? ['is-saving'] : [])],
        extendedProps: { kind: CalendarEventKind.Booking, booking, isSaving },
    }
}

const getUnavailableEvent = (date: string, now: LocalDateTime) => {
    if (isWeekend(date) || date < now.date) {
        return createBackgroundEvent(CalendarEventKind.Unavailable, date, WORKDAY_START, WORKDAY_END)
    }

    if (date > now.date || now.minutes <= WORKDAY_START_MINUTES) {
        return null
    }

    const passedUntil = toTime(Math.min(Math.floor(now.minutes), WORKDAY_END_MINUTES))

    return createBackgroundEvent(CalendarEventKind.Unavailable, date, WORKDAY_START, passedUntil)
}

const getSlotsEvent = (date: string, now: LocalDateTime): Calendar.EventInput | null => {
    const firstStart =
        date === now.date ? Math.max(getEarliestStartMinutes(now), WORKDAY_START_MINUTES) : WORKDAY_START_MINUTES
    const starts = Array.from(
        { length: Math.max((LAST_START_MINUTES - firstStart) / TIME_STEP_MINUTES + 1, 0) },
        (_, index) => toTime(firstStart + index * TIME_STEP_MINUTES),
    )

    if (isWeekend(date) || date < now.date || !starts.length) {
        return null
    }

    return {
        ...createBackgroundEvent(
            CalendarEventKind.Slots,
            date,
            starts[0],
            toTime(LAST_START_MINUTES + TIME_STEP_MINUTES),
        ),
        extendedProps: { kind: CalendarEventKind.Slots, date, starts },
    }
}

export const getNowOffset = (minutes: number) =>
    (Math.min(Math.max(minutes, WORKDAY_START_MINUTES), WORKDAY_END_MINUTES) - WORKDAY_START_MINUTES) /
    (WORKDAY_END_MINUTES - WORKDAY_START_MINUTES)

const getNowEvent = (dates: string[], now: LocalDateTime): Calendar.EventInput | null => {
    if (!dates.includes(now.date)) {
        return null
    }

    return {
        ...createBackgroundEvent(CalendarEventKind.Now, now.date, WORKDAY_START, WORKDAY_END),
        extendedProps: { kind: CalendarEventKind.Now, offset: getNowOffset(now.minutes) },
    }
}

export const getCalendarEvents = ({ range, bookings, now, savingIds }: CalendarEventsInput): Calendar.EventInput[] => {
    const dates = listDates(range)
    const unavailable = dates.map((date) => getUnavailableEvent(date, now)).filter((event) => event !== null)
    const slots = dates.map((date) => getSlotsEvent(date, now)).filter((event) => event !== null)
    const nowEvent = getNowEvent(dates, now)

    return [
        ...unavailable,
        ...slots,
        ...(nowEvent ? [nowEvent] : []),
        ...bookings.map((booking) => toBookingEvent(booking, now, savingIds)),
    ]
}
