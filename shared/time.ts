import { TIME_STEP_MINUTES } from '@/shared/constants'
import type { DateRange, LocalDateTime } from '@/shared/types'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const MS_PER_DAY = 24 * 60 * 60 * 1000

const pad = (value: number) => String(value).padStart(2, '0')

const toUtcDate = (date: string) => new Date(`${date}T00:00:00Z`)

const fromUtcDate = (value: Date) => value.toISOString().slice(0, 10)

const getMondayBasedWeekday = (date: string) => (toUtcDate(date).getUTCDay() + 6) % 7

// Date.UTC maps years 0–99 to 1900–1999, so the year is set separately.
const fromUtcParts = (year: number, monthIndex: number, day: number) => {
    const value = new Date(0)
    value.setUTCFullYear(year, monthIndex, day)

    return fromUtcDate(value)
}

const getLastDayOfMonth = (date: string) => fromUtcParts(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0)

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

export const toTime = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`

export const isTimeString = (value: string) => TIME_PATTERN.test(value)

export const isDateString = (value: string) => {
    const parsed = toUtcDate(value)

    return DATE_PATTERN.test(value) && !Number.isNaN(parsed.getTime()) && fromUtcDate(parsed) === value
}

export const addDays = (date: string, days: number) =>
    fromUtcDate(new Date(toUtcDate(date).getTime() + days * MS_PER_DAY))

export const getWeekStart = (date: string) => addDays(date, -getMondayBasedWeekday(date))

export const isWeekend = (date: string) => getMondayBasedWeekday(date) >= 5

export const toDateString = (value: Date) =>
    `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`

export const toLocalDateTime = (now: Date): LocalDateTime => ({
    date: toDateString(now),
    minutes: now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60,
})

export const ceilToStep = (minutes: number) => Math.ceil(minutes / TIME_STEP_MINUTES) * TIME_STEP_MINUTES

export const listDates = ({ from, to }: DateRange) => {
    const dates: string[] = []

    for (let date = from; date <= to; date = addDays(date, 1)) {
        dates.push(date)
    }

    return dates
}

export const getMonthStart = (date: string, monthOffset = 0) =>
    fromUtcParts(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1 + monthOffset, 1)

export const getMonthRange = (date: string): DateRange => {
    const firstDay = `${date.slice(0, 7)}-01`
    const lastDay = getLastDayOfMonth(date)

    return {
        from: addDays(firstDay, -getMondayBasedWeekday(firstDay)),
        to: addDays(lastDay, 6 - getMondayBasedWeekday(lastDay)),
    }
}
