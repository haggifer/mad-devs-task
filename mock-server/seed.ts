import { isOverlapping } from '@/shared/booking-rules'
import { WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { addDays, isWeekend, toMinutes, toTime } from '@/shared/time'
import type { Booking } from '@/shared/types'

type Random = () => number

const DAYS_BEFORE = 7
const DAYS_AFTER = 14
const MAX_BOOKINGS_PER_DAY = 2
const DAY_BUDGET_MINUTES = (WORKDAY_END_MINUTES - WORKDAY_START_MINUTES) / 2
const DURATIONS = [30, 45, 60, 90, 120]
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

const placeBooking = (date: string, placed: Booking[], budget: number, random: Random): Booking | null => {
    const duration = pick(
        DURATIONS.filter((value) => value <= budget),
        random,
    )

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

const generateDayBookings = (date: string, random: Random) => {
    const count = Math.floor(random() * (MAX_BOOKINGS_PER_DAY + 1))
    const placed: Booking[] = []
    let budget = DAY_BUDGET_MINUTES

    for (let index = 0; index < count && budget >= DURATIONS[0]; index++) {
        const booking = placeBooking(date, placed, budget, random)

        if (booking) {
            placed.push(booking)
            budget -= toMinutes(booking.end) - toMinutes(booking.start)
        }
    }

    return placed
}

export const generateSampleBookings = (today: string, random: Random = Math.random): Booking[] => {
    const dates = Array.from({ length: DAYS_BEFORE + DAYS_AFTER + 1 }, (_, index) =>
        addDays(today, index - DAYS_BEFORE),
    )

    return dates.filter((date) => !isWeekend(date)).flatMap((date) => generateDayBookings(date, random))
}
