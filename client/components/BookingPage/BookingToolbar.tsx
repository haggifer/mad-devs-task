import { ConflictSwitch } from '@/client/components/ConflictSwitch'
import { LeftOutlined, PlusOutlined, RightOutlined } from '@ant-design/icons'
import { Button, DatePicker, Typography } from 'antd'
import dayjs from 'dayjs'

interface IProps {
    selectedDate: string
    today: string
    isEmpty: boolean
    onDateChange: (date: string) => void
    onMonthChange: (offset: number) => void
    onCreate: () => void
}

const DATE_FORMAT = 'YYYY-MM-DD'
const MONTH_FORMAT = new Intl.DateTimeFormat('ru', { month: 'long', year: 'numeric' })

const formatMonth = (date: string) => {
    const label = MONTH_FORMAT.format(new Date(`${date}T00:00:00`))

    return label.charAt(0).toUpperCase() + label.slice(1)
}

export function BookingToolbar({ selectedDate, today, isEmpty, onDateChange, onMonthChange, onCreate }: IProps) {
    return (
        <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="d-flex align-items-center gap-1">
                <Button icon={<LeftOutlined />} aria-label="Предыдущий месяц" onClick={() => onMonthChange(-1)} />
                <Button icon={<RightOutlined />} aria-label="Следующий месяц" onClick={() => onMonthChange(1)} />
                <Button onClick={() => onDateChange(today)}>Сегодня</Button>
            </div>
            <Typography.Title level={4} className="m-0 d-none d-sm-block">
                {formatMonth(selectedDate)}
            </Typography.Title>
            <DatePicker
                style={{ width: '8.5rem' }}
                aria-label="Перейти к дате"
                allowClear={false}
                format="D MMM YYYY"
                value={dayjs(selectedDate)}
                onChange={(value) => value && onDateChange(value.format(DATE_FORMAT))}
            />
            <div className="d-flex align-items-center gap-2 ms-auto">
                {isEmpty ? <Typography.Text type="secondary">Нет бронирований</Typography.Text> : null}
                <ConflictSwitch isCompact />
                <Button type="primary" icon={<PlusOutlined />} aria-label="Новая бронь" onClick={onCreate}>
                    <span className="d-none d-sm-inline">Новая бронь</span>
                </Button>
            </div>
        </div>
    )
}
