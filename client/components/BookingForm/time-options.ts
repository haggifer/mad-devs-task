import { TIME_STEP_MINUTES, WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { toMinutes, toTime } from '@/shared/time'

const createTimeOptions = (from: number, to: number) =>
    Array.from({ length: (to - from) / TIME_STEP_MINUTES + 1 }, (_, index) => {
        const time = toTime(from + index * TIME_STEP_MINUTES)

        return { value: time, label: time }
    })

export const START_OPTIONS = createTimeOptions(WORKDAY_START_MINUTES, WORKDAY_END_MINUTES - TIME_STEP_MINUTES)

export const END_OPTIONS = createTimeOptions(WORKDAY_START_MINUTES + TIME_STEP_MINUTES, WORKDAY_END_MINUTES)

export const shiftEnd = (previousStart: string, nextStart: string, end: string) => {
    const duration = toMinutes(end) - toMinutes(previousStart)

    if (duration <= 0) {
        return end
    }

    return toTime(Math.min(toMinutes(nextStart) + duration, WORKDAY_END_MINUTES))
}
