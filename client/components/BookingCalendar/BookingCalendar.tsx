'use client'

import {
    CalendarEventKind,
    getCalendarEvents,
    getEventBooking,
    getTitleRows,
    hasRoomForTime,
    toBookingTimes,
} from '@/client/components/BookingCalendar/calendar-events'
import { useStyles } from '@/client/components/BookingCalendar/styles'
import { useSlotHeight } from '@/client/hooks/useSlotHeight'
import { TIME_STEP_MINUTES, WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { listDates, toTime } from '@/shared/time'
import type { Booking, BookingInput, DateRange, LocalDateTime } from '@/shared/types'
import { EventCalendar, Interaction, TimeGrid, type Calendar } from '@event-calendar/react'
import '@event-calendar/react/index.css'
import { Spin, Typography } from 'antd'
import { useEffect, useRef, type MouseEvent } from 'react'

type BookingTimes = Omit<BookingInput, 'title'>

interface IProps {
    range: DateRange
    bookings: Booking[]
    now: LocalDateTime
    isLoading: boolean
    savingIds: string[]
    isLocked: boolean
    scrollDate: string
    scrollRequest: number
    onSlotClick: (date: string, start: string) => void
    onBookingClick: (booking: Booking) => void
    onBookingDrop: (booking: Booking, times: BookingTimes) => void
    canDrop: (booking: Booking, times: BookingTimes) => boolean
}

const PLUGINS = [TimeGrid, Interaction]
const SLOT_MINUTES = 30
const SLOT_LIMITS = {
    slotCount: (WORKDAY_END_MINUTES - WORKDAY_START_MINUTES) / SLOT_MINUTES,
    minRem: 2.75 / (60 / SLOT_MINUTES),
}
const SLOT_MIN_TIME = toTime(WORKDAY_START_MINUTES)
const SLOT_MAX_TIME = toTime(WORKDAY_END_MINUTES)
const SLOT_DURATION = toTime(SLOT_MINUTES)
const SNAP_DURATION = toTime(TIME_STEP_MINUTES)
const TIME_FORMAT: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hour12: false }
const DAY_HEADER_FORMAT: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }
const COLUMN_WIDTH = 'clamp(140px, calc((100cqw - 3.5rem) / 7), 12rem)'
const HEADER_TOOLBAR = { start: '', center: '', end: '' }

const scrollToDate = (container: HTMLElement, dates: string[], date: string) => {
    const main = container.querySelector<HTMLElement>('.ec-main')
    const day = container.querySelectorAll<HTMLElement>('.ec-body .ec-day')[dates.indexOf(date)]
    const sidebar = container.querySelector<HTMLElement>('.ec-body .ec-sidebar')

    if (!main || !day) {
        return
    }

    const offset = day.getBoundingClientRect().left - main.getBoundingClientRect().left + main.scrollLeft
    main.scrollLeft = offset - (sidebar?.offsetWidth ?? 0)
}

export function BookingCalendar({
    range,
    bookings,
    now,
    isLoading,
    savingIds,
    isLocked,
    scrollDate,
    scrollRequest,
    onSlotClick,
    onBookingClick,
    onBookingDrop,
    canDrop,
}: IProps) {
    const { styles, cx } = useStyles()
    const containerRef = useRef<HTMLDivElement>(null)

    const slotHeight = useSlotHeight(containerRef, SLOT_LIMITS)

    const dates = listDates(range)
    const events = getCalendarEvents({ range, bookings, now, savingIds })

    const handleSlotsClick = (date: string, event: MouseEvent<HTMLElement>) => {
        const start = (event.target as HTMLElement).dataset.start

        if (start) {
            onSlotClick(date, start)
        }
    }

    const handleEventClick = ({ event }: Calendar.EventClickInfo) => {
        const booking = getEventBooking(event)

        if (booking) {
            onBookingClick(booking)
        }
    }

    const handleDragConstraint = ({ event, oldEvent }: Calendar.EventDropInfo) => {
        const booking = getEventBooking(oldEvent)

        return booking ? canDrop(booking, toBookingTimes(event.start, event.end)) : false
    }

    const handleEventDrop = ({ event, oldEvent }: Calendar.EventDropInfo) => {
        const booking = getEventBooking(oldEvent)

        if (booking) {
            onBookingDrop(booking, toBookingTimes(event.start, event.end))
        }
    }

    const renderEventContent = ({ event, timeText }: Calendar.EventContentInfo) => {
        if (event.extendedProps.kind === CalendarEventKind.Now) {
            const percent = Number(event.extendedProps.offset) * 100

            return (
                <div
                    className={styles.nowLine}
                    style={{ insetBlockStart: `${percent}%`, transform: `translateY(-${percent}%)` }}
                />
            )
        }

        if (event.extendedProps.kind === CalendarEventKind.Slots) {
            const date = String(event.extendedProps.date)

            return (
                <div className={styles.slots} aria-hidden onClick={(clickEvent) => handleSlotsClick(date, clickEvent)}>
                    {(event.extendedProps.starts as string[]).map((start) => (
                        <div key={start} className={styles.slot} data-start={start} />
                    ))}
                </div>
            )
        }

        const booking = getEventBooking(event)

        if (!booking) {
            return null
        }

        const durationMinutes = (event.end.getTime() - event.start.getTime()) / 60_000
        const title = (
            <Typography.Paragraph
                className={cx(styles.eventTitle, !booking.title && styles.untitled)}
                ellipsis={{
                    rows: getTitleRows(durationMinutes, slotHeight),
                    tooltip: { title: String(event.title), placement: 'bottom' },
                }}
            >
                {String(event.title)}
            </Typography.Paragraph>
        )

        return (
            <div className={styles.eventBody}>
                <span className={hasRoomForTime(durationMinutes, slotHeight) ? styles.eventTime : 'visually-hidden'}>
                    {timeText}
                </span>
                {title}
            </div>
        )
    }

    useEffect(() => {
        const container = containerRef.current
        const frame = requestAnimationFrame(() => container && scrollToDate(container, dates, scrollDate))

        return () => cancelAnimationFrame(frame)
        // `scrollRequest` scrolls again when the same date is picked twice, e.g. «Сегодня» after scrolling away.
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `dates` is derived from `range.from` and `range.to`
    }, [range.from, range.to, scrollDate, scrollRequest])

    return (
        <div ref={containerRef} className={styles.container} aria-busy={isLoading || isLocked} inert={isLocked}>
            {isLoading || isLocked ? (
                <div className={styles.overlay}>
                    <Spin aria-label={isLocked ? 'Сохранение брони' : 'Загрузка бронирований'} />
                </div>
            ) : null}
            <EventCalendar
                plugins={PLUGINS}
                view="timeGridWeek"
                date={range.from}
                duration={{ days: dates.length }}
                firstDay={1}
                locale="ru"
                headerToolbar={HEADER_TOOLBAR}
                allDaySlot={false}
                slotMinTime={SLOT_MIN_TIME}
                slotMaxTime={SLOT_MAX_TIME}
                slotDuration={SLOT_DURATION}
                snapDuration={SNAP_DURATION}
                slotLabelInterval="01:00"
                slotLabelFormat={TIME_FORMAT}
                slotHeight={slotHeight}
                eventTimeFormat={TIME_FORMAT}
                dayHeaderFormat={DAY_HEADER_FORMAT}
                columnWidth={COLUMN_WIDTH}
                height="100%"
                editable={false}
                eventStartEditable
                eventDurationEditable={false}
                longPressDelay={400}
                eventLongPressDelay={400}
                dragScroll
                events={events}
                eventContent={renderEventContent}
                eventClick={handleEventClick}
                dragConstraint={handleDragConstraint}
                eventDrop={handleEventDrop}
            />
        </div>
    )
}
