import {
    MAX_DURATION_MINUTES,
    MIN_DURATION_MINUTES,
    TIME_STEP_MINUTES,
    WORKDAY_END_MINUTES,
    WORKDAY_START_MINUTES,
} from '@/shared/constants'
import { isDateString, isTimeString, isWeekend, toMinutes, toTime } from '@/shared/time'
import { RuleViolation, type Booking, type BookingInput, type LocalDateTime } from '@/shared/types'

export interface RuleContext {
    now: LocalDateTime
    bookings: Booking[]
    original?: Booking
}

interface AvailabilityContext {
    now: LocalDateTime
    bookings: Booking[]
    excludeId?: string
}

type TimeSpan = Pick<Booking, 'date' | 'start' | 'end'>

export const isFormatValid = (input: BookingInput) =>
    isDateString(input.date) && isTimeString(input.start) && isTimeString(input.end)

const isOnStep = (time: string) => toMinutes(time) % TIME_STEP_MINUTES === 0

const hasStartChanged = (input: BookingInput, original?: Booking) =>
    !original || original.date !== input.date || original.start !== input.start

export const isOverlapping = (a: TimeSpan, b: TimeSpan) =>
    a.date === b.date && toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end)

const isStartTaken = (input: BookingInput, other: TimeSpan) =>
    isOverlapping(other, input) && toMinutes(input.start) >= toMinutes(other.start)

const isEndTaken = (input: BookingInput, other: TimeSpan) =>
    isOverlapping(other, input) &&
    (toMinutes(input.start) < toMinutes(other.start) || toMinutes(input.end) <= toMinutes(other.end))

// Strictly after the current moment, so a client clock that only ticks each minute and the server's exact clock
// never disagree about whether a step has started.
export const getEarliestStartMinutes = (now: LocalDateTime) =>
    (Math.floor(now.minutes / TIME_STEP_MINUTES) + 1) * TIME_STEP_MINUTES

export const isBookingFinished = (booking: TimeSpan, now: LocalDateTime) =>
    booking.date < now.date || (booking.date === now.date && toMinutes(booking.end) <= now.minutes)

const getDurationViolations = (start: number, end: number) => {
    if (start >= end) {
        return [RuleViolation.StartNotBeforeEnd]
    }

    if (end - start < MIN_DURATION_MINUTES) {
        return [RuleViolation.TooShort]
    }

    return end - start > MAX_DURATION_MINUTES ? [RuleViolation.TooLong] : []
}

const isStartInPast = (input: BookingInput, { now, original }: RuleContext) => {
    if (input.date !== now.date) {
        return input.date < now.date
    }

    return hasStartChanged(input, original) && toMinutes(input.start) < getEarliestStartMinutes(now)
}

const isEndInPast = (input: BookingInput, { now }: RuleContext) =>
    input.date === now.date && toMinutes(input.end) <= now.minutes

export const getRuleViolations = (input: BookingInput, context: RuleContext): RuleViolation[] => {
    if (!isFormatValid(input)) {
        return [RuleViolation.InvalidFormat]
    }

    if (context.original && isBookingFinished(context.original, context.now)) {
        return [RuleViolation.Finished]
    }

    const start = toMinutes(input.start)
    const end = toMinutes(input.end)
    const others = context.bookings.filter((booking) => booking.id !== context.original?.id)

    return [
        ...(isOnStep(input.start) && isOnStep(input.end) ? [] : [RuleViolation.OffStep]),
        ...(start < WORKDAY_START_MINUTES || end > WORKDAY_END_MINUTES ? [RuleViolation.OutsideWorkday] : []),
        ...getDurationViolations(start, end),
        ...(isWeekend(input.date) ? [RuleViolation.Weekend] : []),
        ...(isStartInPast(input, context) ? [RuleViolation.InPast] : []),
        ...(isEndInPast(input, context) ? [RuleViolation.EndInPast] : []),
        ...(others.some((booking) => isStartTaken(input, booking)) ? [RuleViolation.StartOverlap] : []),
        ...(others.some((booking) => isEndTaken(input, booking)) ? [RuleViolation.EndOverlap] : []),
    ]
}

export const getAvailableStarts = (date: string, durationMinutes: number, context: AvailabilityContext) => {
    const bookings = context.bookings.filter((booking) => booking.id !== context.excludeId)
    const starts: string[] = []

    for (
        let start = WORKDAY_START_MINUTES;
        start + durationMinutes <= WORKDAY_END_MINUTES;
        start += TIME_STEP_MINUTES
    ) {
        const input = { date, start: toTime(start), end: toTime(start + durationMinutes) }

        if (getRuleViolations(input, { now: context.now, bookings }).length === 0) {
            starts.push(input.start)
        }
    }

    return starts
}
