import { useStyles } from '@/client/components/BookingPage/styles'
import { ConflictSwitch } from '@/client/components/ConflictSwitch'
import { getMonthStart } from '@/shared/time'
import { AimOutlined, LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons'
import { Button, DatePicker, Tooltip } from 'antd'
import dayjs from 'dayjs'

interface IProps {
    selectedDate: string
    today: string
    onDateChange: (date: string) => void
    onMonthChange: (offset: number) => void
    onCreate: () => void
}

const DATE_FORMAT = 'YYYY-MM-DD'
const MONTH_FORMAT = new Intl.DateTimeFormat('ru', { month: 'long' })
const SHORT_MONTH_FORMAT = new Intl.DateTimeFormat('ru', { month: 'short' })

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const formatWith = (format: Intl.DateTimeFormat, date: string) =>
    capitalize(format.format(new Date(`${date}T00:00:00`)))

const MonthLabel = ({ date }: { date: string }) => (
    <>
        <span className="d-none d-md-inline">{formatWith(MONTH_FORMAT, date)}</span>
        <span className="d-md-none">{formatWith(SHORT_MONTH_FORMAT, date)}</span>
    </>
)

export function BookingToolbar({ selectedDate, today, onDateChange, onMonthChange, onCreate }: IProps) {
    const { styles } = useStyles()

    const previousMonth = getMonthStart(selectedDate, -1)
    const nextMonth = getMonthStart(selectedDate, 1)

    return (
        <div className="d-flex flex-wrap align-items-center gap-2">
            <div className={styles.dateNav}>
                <Button
                    className={styles.monthButton}
                    icon={<LeftOutlined />}
                    aria-label={`Предыдущий месяц: ${formatWith(MONTH_FORMAT, previousMonth)}`}
                    onClick={() => onMonthChange(-1)}
                >
                    <MonthLabel date={previousMonth} />
                </Button>
                <DatePicker
                    className={styles.datePicker}
                    aria-label="Перейти к дате"
                    allowClear={false}
                    format="D MMM YYYY"
                    value={dayjs(selectedDate)}
                    onChange={(value) => value && onDateChange(value.format(DATE_FORMAT))}
                />
                <Tooltip title="Сегодня">
                    <Button icon={<AimOutlined />} aria-label="Сегодня" onClick={() => onDateChange(today)} />
                </Tooltip>
                <Button
                    className={styles.monthButton}
                    icon={<RightOutlined />}
                    iconPlacement="end"
                    aria-label={`Следующий месяц: ${formatWith(MONTH_FORMAT, nextMonth)}`}
                    onClick={() => onMonthChange(1)}
                >
                    <MonthLabel date={nextMonth} />
                </Button>
            </div>
            <div className={styles.actions}>
                <span className={styles.conflictSwitch}>
                    <ConflictSwitch />
                </span>
                <Button
                    className={styles.createButton}
                    type="primary"
                    icon={<PlusOutlined />}
                    aria-label="Новая бронь"
                    onClick={onCreate}
                >
                    <span className={styles.createLabel}>Новая бронь</span>
                </Button>
            </div>
        </div>
    )
}
