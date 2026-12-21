import { TIME_STEP_MINUTES, WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { addDays, getWeekStart, isWeekend, toTime } from '@/shared/time'
import type { Booking } from '@/shared/types'

type Random = () => number

const DAYS_BEFORE = 7
const DAYS_AFTER = 14
const MIN_DAYS_FOR_TWO_LONG = 4
const LONG_DAY_PLAN = [120]
const COVERING_PLANS = [
    [90, 30],
    [60, 45],
]
const SHORT_DAY_PLANS = [
    [60],
    [90],
    [30, 30],
    [45, 30],
    [45, 45],
    [60, 30],
    [60, 45],
    [60, 60],
    [90, 30],
    [30, 30, 30],
    [45, 30, 30],
    [45, 45, 30],
    [60, 30, 30],
    [30, 30, 30, 30],
]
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

const shuffle = <T>(items: T[], random: Random) => {
    const result = [...items]

    for (let index = result.length - 1; index > 0; index--) {
        const other = Math.floor(random() * (index + 1))
        ;[result[index], result[other]] = [result[other], result[index]]
    }

    return result
}

const pickTitle = (random: Random) => (random() < UNTITLED_SHARE ? undefined : pick(SAMPLE_TITLES, random))

const getLongDayCount = (dayCount: number, random: Random) =>
    dayCount >= MIN_DAYS_FOR_TWO_LONG ? 1 + Math.floor(random() * 2) : 1

const planWeek = (dates: string[], random: Random) => {
    const longPlans = Array.from({ length: getLongDayCount(dates.length, random) }, () => LONG_DAY_PLAN)
    const required = [...longPlans, ...COVERING_PLANS].slice(0, dates.length)
    const rest = Array.from({ length: dates.length - required.length }, () => pick(SHORT_DAY_PLANS, random))
    const plans = shuffle([...required, ...rest], random)

    return dates.map((date, index) => ({ date, durations: plans[index] }))
}

const splitFreeTime = (gapCount: number, freeMinutes: number, random: Random) => {
    const gaps = Array.from({ length: gapCount }, () => 0)

    for (let step = 0; step < freeMinutes / TIME_STEP_MINUTES; step++) {
        gaps[Math.floor(random() * gapCount)] += TIME_STEP_MINUTES
    }

    return gaps
}

const placeDay = (date: string, durations: number[], random: Random): Booking[] => {
    const ordered = shuffle(durations, random)
    const busyMinutes = ordered.reduce((sum, duration) => sum + duration, 0)
    const gaps = splitFreeTime(ordered.length + 1, WORKDAY_END_MINUTES - WORKDAY_START_MINUTES - busyMinutes, random)
    let cursor = WORKDAY_START_MINUTES

    return ordered.map((duration, index) => {
        const start = cursor + gaps[index]
        cursor = start + duration

        return {
            id: `sample-${date}-${index}`,
            date,
            start: toTime(start),
            end: toTime(cursor),
            title: pickTitle(random),
        }
    })
}

// Map.groupBy would do this, but Safari before 17.4 lacks it and Next adds no polyfill.
const groupByWeek = (dates: string[]) => {
    const weeks = new Map<string, string[]>()

    for (const date of dates) {
        const weekStart = getWeekStart(date)
        weeks.set(weekStart, [...(weeks.get(weekStart) ?? []), date])
    }

    return [...weeks.values()]
}

export const generateSampleBookings = (today: string, random: Random = Math.random): Booking[] => {
    const dates = Array.from({ length: DAYS_BEFORE + DAYS_AFTER + 1 }, (_, index) =>
        addDays(today, index - DAYS_BEFORE),
    ).filter((date) => !isWeekend(date))
    const weeks = groupByWeek(dates)

    return weeks
        .flatMap((weekDates) => planWeek(weekDates, random))
        .flatMap(({ date, durations }) => placeDay(date, durations, random))
}
