import { TIME_STEP_MINUTES, WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { toMinutes, toTime } from '@/shared/time'
import dayjs, { type Dayjs } from 'dayjs'

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const MINUTES = Array.from({ length: 60 }, (_, minute) => minute)

export interface TimeLimits {
    min: number
    max: number
}

export const START_LIMITS: TimeLimits = { min: WORKDAY_START_MINUTES, max: WORKDAY_END_MINUTES - TIME_STEP_MINUTES }

export const END_LIMITS: TimeLimits = { min: WORKDAY_START_MINUTES + TIME_STEP_MINUTES, max: WORKDAY_END_MINUTES }

const createDisabledTime =
    ({ min, max }: TimeLimits) =>
    () => ({
        disabledHours: () => HOURS.filter((hour) => hour * 60 + 59 < min || hour * 60 > max),
        disabledMinutes: (hour: number) =>
            MINUTES.filter((minute) => hour * 60 + minute < min || hour * 60 + minute > max),
    })

export const START_DISABLED_TIME = createDisabledTime(START_LIMITS)

export const END_DISABLED_TIME = createDisabledTime(END_LIMITS)

export const stepTime = (time: string, direction: 1 | -1, { min, max }: TimeLimits) =>
    toTime(Math.min(Math.max(toMinutes(time) + direction * TIME_STEP_MINUTES, min), max))

export const toPickerValue = (time: string) => (time ? dayjs().startOf('day').add(toMinutes(time), 'minute') : null)

export const fromPickerValue = (value: Dayjs | null) => (value ? value.format('HH:mm') : '')

export const shiftEnd = (previousStart: string, nextStart: string, end: string) => {
    const duration = toMinutes(end) - toMinutes(previousStart)

    if (duration <= 0) {
        return end
    }

    return toTime(Math.min(toMinutes(nextStart) + duration, WORKDAY_END_MINUTES))
}
