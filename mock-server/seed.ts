import { isOverlapping } from '@/shared/booking-rules'
import { WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { addDays, getWeekStart, isWeekend, toMinutes, toTime } from '@/shared/time'
import type { Booking } from '@/shared/types'

type Random = () => number

const DAYS_BEFORE = 7
const DAYS_AFTER = 14
const MAX_BOOKINGS_PER_DAY = 2
const MAX_LONG_BOOKINGS_PER_WEEK = 2
const DAY_BUDGET_MINUTES = (WORKDAY_END_MINUTES - WORKDAY_START_MINUTES) / 2
const LONG_DURATION = 120
const SHORT_DURATIONS = [30, 30, 45, 45, 60, 90]
const START_STEP_MINUTES = 30
const PLACEMENT_ATTEMPTS = 20
const UNTITLED_SHARE = 0.2
const SAMPLE_TITLES = [
    'Планёрка',
    'Созвон с клиентом',
    'Собеседование',
    'Ретроспектива',
    'Встреча один на один',
    'Демо спринта',
    'Обсуждение дизайна',
    'Разбор инцидента',
    'Планирование релиза',
]

const pick = <T>(items: T[], random: Random) => items[Math.floor(random() * items.length)]

const pickTitle = (random: Random) => (random() < UNTITLED_SHARE ? undefined : pick(SAMPLE_TITLES, random))

const pickStart = (duration: number, random: Random) => {
    const slotCount = (WORKDAY_END_MINUTES - duration - WORKDAY_START_MINUTES) / START_STEP_MINUTES + 1

    return WORKDAY_START_MINUTES + Math.floor(random() * Math.floor(slotCount)) * START_STEP_MINUTES
}

const getDuration = (booking: Booking) => toMinutes(booking.end) - toMinutes(booking.start)

const pickLongDays = (dates: string[], random: Random) => {
    const longDays = new Set<string>()
    const weeks = Map.groupBy(dates, getWeekStart)

    for (const weekDates of weeks.values()) {
        const count = Math.min(1 + Math.floor(random() * MAX_LONG_BOOKINGS_PER_WEEK), weekDates.length)
        const remaining = [...weekDates]

        for (let index = 0; index < count; index++) {
            longDays.add(remaining.splice(Math.floor(random() * remaining.length), 1)[0])
        }
    }

    return longDays
}

const placeBooking = (date: string, placed: Booking[], duration: number, random: Random): Booking | null => {
    for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
        const start = pickStart(duration, random)
        const candidate = {
            id: `sample-${date}-${placed.length}`,
            date,
            start: toTime(start),
            end: toTime(start + duration),
            title: pickTitle(random),
        }

        if (!placed.some((booking) => isOverlapping(booking, candidate))) {
            return candidate
        }
    }

    return null
}

const getDurations = (hasLongBooking: boolean, random: Random) => {
    const count = Math.floor(random() * (MAX_BOOKINGS_PER_DAY + 1))
    const shortCount = hasLongBooking ? Math.max(count - 1, 0) : count
    const shorts = Array.from({ length: shortCount }, () => pick(SHORT_DURATIONS, random))

    return hasLongBooking ? [LONG_DURATION, ...shorts] : shorts
}

const generateDayBookings = (date: string, hasLongBooking: boolean, random: Random) => {
    const placed: Booking[] = []

    for (const duration of getDurations(hasLongBooking, random)) {
        const budget = DAY_BUDGET_MINUTES - placed.reduce((sum, booking) => sum + getDuration(booking), 0)
        const booking = duration <= budget ? placeBooking(date, placed, duration, random) : null

        if (booking) {
            placed.push(booking)
        }
    }

    return placed
}

export const generateSampleBookings = (today: string, random: Random = Math.random): Booking[] => {
    const dates = Array.from({ length: DAYS_BEFORE + DAYS_AFTER + 1 }, (_, index) =>
        addDays(today, index - DAYS_BEFORE),
    ).filter((date) => !isWeekend(date))
    const longDays = pickLongDays(dates, random)

    return dates.flatMap((date) => generateDayBookings(date, longDays.has(date), random))
}
