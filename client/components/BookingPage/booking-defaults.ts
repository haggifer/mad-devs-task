import type { BookingFormValues } from '@/client/components/BookingForm/types'
import { getAvailableStarts, getEarliestStartMinutes } from '@/shared/booking-rules'
import { MIN_DURATION_MINUTES, WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { addDays, isWeekend, toMinutes, toTime } from '@/shared/time'
import type { Booking, DateRange, LocalDateTime } from '@/shared/types'

const DEFAULT_DURATION_MINUTES = 60
const SEARCH_DAYS = 14

const createValues = (date: string, startMinutes: number): BookingFormValues => ({
    date,
    start: toTime(startMinutes),
    end: toTime(Math.min(startMinutes + DEFAULT_DURATION_MINUTES, WORKDAY_END_MINUTES)),
    title: '',
})

export const isSlotBookable = (date: string, start: string, now: LocalDateTime) =>
    !isWeekend(date) &&
    date >= now.date &&
    (date > now.date || toMinutes(start) >= getEarliestStartMinutes(now)) &&
    toMinutes(start) <= WORKDAY_END_MINUTES - MIN_DURATION_MINUTES

export const getSlotValues = (date: string, start: string): BookingFormValues => createValues(date, toMinutes(start))

export const getSearchRange = (today: string): DateRange => ({ from: today, to: addDays(today, SEARCH_DAYS - 1) })

export const getFirstFreeValues = (now: LocalDateTime, bookings: Booking[]): BookingFormValues => {
    for (let offset = 0; offset < SEARCH_DAYS; offset++) {
        const date = addDays(now.date, offset)
        const [start] = getAvailableStarts(date, DEFAULT_DURATION_MINUTES, { now, bookings })

        if (start) {
            return createValues(date, toMinutes(start))
        }
    }

    return createValues(now.date, WORKDAY_START_MINUTES)
}
