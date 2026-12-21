import { TIME_STEP_MINUTES, WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { toMinutes, toTime } from '@/shared/time'
import dayjs, { type Dayjs } from 'dayjs'

const HOURS = Array.from({ length: 24 }, (_, hour) => hour)
const MINUTES = Array.from({ length: 60 }, (_, minute) => minute)

const createDisabledTime = (from: number, to: number) => () => ({
    disabledHours: () => HOURS.filter((hour) => hour * 60 + 59 < from || hour * 60 > to),
    disabledMinutes: (hour: number) => MINUTES.filter((minute) => hour * 60 + minute < from || hour * 60 + minute > to),
})

export const START_DISABLED_TIME = createDisabledTime(WORKDAY_START_MINUTES, WORKDAY_END_MINUTES - TIME_STEP_MINUTES)

export const END_DISABLED_TIME = createDisabledTime(WORKDAY_START_MINUTES + TIME_STEP_MINUTES, WORKDAY_END_MINUTES)

export const toPickerValue = (time: string) => (time ? dayjs().startOf('day').add(toMinutes(time), 'minute') : null)

export const fromPickerValue = (value: Dayjs | null) => (value ? value.format('HH:mm') : '')

export const shiftEnd = (previousStart: string, nextStart: string, end: string) => {
    const duration = toMinutes(end) - toMinutes(previousStart)

    if (duration <= 0) {
        return end
    }

    return toTime(Math.min(toMinutes(nextStart) + duration, WORKDAY_END_MINUTES))
}
