import { useStyles } from '@/client/components/BookingForm/styles'
import { stepTime, type TimeLimits } from '@/client/components/BookingForm/time-options'
import { TIME_STEP_MINUTES } from '@/shared/constants'
import { toMinutes } from '@/shared/time'
import { DownOutlined, UpOutlined } from '@ant-design/icons'
import type { MouseEvent } from 'react'

interface IProps {
    value: string
    limits: TimeLimits
    label: string
    onStep: (value: string) => void
}

const keepPickerClosed = (event: MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
}

export function TimeStepper({ value, limits, label, onStep }: IProps) {
    const { styles } = useStyles()

    const minutes = value ? toMinutes(value) : null

    const handleStep = (event: MouseEvent, direction: 1 | -1) => {
        event.stopPropagation()
        onStep(stepTime(value, direction, limits))
    }

    return (
        <span className={styles.stepper}>
            <button
                type="button"
                className={styles.stepButton}
                aria-label={`${label}: на ${TIME_STEP_MINUTES} минут позже`}
                disabled={minutes === null || minutes >= limits.max}
                onMouseDown={keepPickerClosed}
                onClick={(event) => handleStep(event, 1)}
            >
                <UpOutlined />
            </button>
            <button
                type="button"
                className={styles.stepButton}
                aria-label={`${label}: на ${TIME_STEP_MINUTES} минут раньше`}
                disabled={minutes === null || minutes <= limits.min}
                onMouseDown={keepPickerClosed}
                onClick={(event) => handleStep(event, -1)}
            >
                <DownOutlined />
            </button>
        </span>
    )
}
