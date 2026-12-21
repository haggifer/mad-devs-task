'use client'

import {
    CalendarEventKind,
    getCalendarEvents,
    getEventBooking,
    getTitleRows,
    SHORT_BOOKING_MINUTES,
    toBookingTimes,
    toClockTime,
} from '@/client/components/BookingCalendar/calendar-events'
import { useStyles } from '@/client/components/BookingCalendar/styles'
import { useSlotHeight } from '@/client/hooks/useSlotHeight'
import { useSlotHoverLine } from '@/client/hooks/useSlotHoverLine'
import { TIME_STEP_MINUTES, WORKDAY_END_MINUTES, WORKDAY_START_MINUTES } from '@/shared/constants'
import { listDates, toDateString, toTime } from '@/shared/time'
import type { Booking, BookingInput, DateRange, LocalDateTime } from '@/shared/types'
import { EventCalendar, Interaction, TimeGrid, type Calendar } from '@event-calendar/react'
import '@event-calendar/react/index.css'
import { Spin, Typography } from 'antd'
import { useEffect, useRef } from 'react'

type BookingTimes = Omit<BookingInput, 'title'>

interface IProps {
    range: DateRange
    bookings: Booking[]
    now: LocalDateTime
    isLoading: boolean
    savingIds: string[]
    scrollDate: string
    onSlotClick: (date: string, start: string) => void
    onBookingClick: (booking: Booking) => void
    onBookingDrop: (booking: Booking, times: BookingTimes) => void
    canDrop: (booking: Booking, times: BookingTimes) => boolean
    canCreateAt: (date: string, start: string) => boolean
}

const PLUGINS = [TimeGrid, Interaction]
const SLOT_MINUTES = 30
const SLOT_LIMITS = {
    slotCount: (WORKDAY_END_MINUTES - WORKDAY_START_MINUTES) / SLOT_MINUTES,
    minRem: 2.75 / (60 / SLOT_MINUTES),
    maxRem: 5 / (60 / SLOT_MINUTES),
}
const SLOT_MIN_TIME = toTime(WORKDAY_START_MINUTES)
const SLOT_MAX_TIME = toTime(WORKDAY_END_MINUTES)
const SLOT_DURATION = toTime(SLOT_MINUTES)
const SNAP_DURATION = toTime(TIME_STEP_MINUTES)
const TIME_FORMAT: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hour12: false }
const DAY_HEADER_FORMAT: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }
const COLUMN_WIDTH = 'clamp(6rem, calc((100cqw - 3.5rem) / 7), 12rem)'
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
    scrollDate,
    onSlotClick,
    onBookingClick,
    onBookingDrop,
    canDrop,
    canCreateAt,
}: IProps) {
    const { styles, cx } = useStyles()
    const containerRef = useRef<HTMLDivElement>(null)
    const calendarRef = useRef<Calendar>(null)

    const slotHeight = useSlotHeight(containerRef, SLOT_LIMITS)
    const { hoverLine, handlePointerMove, clearHoverLine } = useSlotHoverLine({
        containerRef,
        calendarRef,
        slotHeight,
        slotMinutes: SLOT_MINUTES,
        canCreateAt: (date) => canCreateAt(toDateString(date), toClockTime(date)),
    })

    const dates = listDates(range)
    const events = getCalendarEvents({ range, bookings, now, isLoading, savingIds })

    const handleDateClick = ({ date }: Calendar.DateClickInfo) => onSlotClick(toDateString(date), toClockTime(date))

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
        if (event.extendedProps.kind === CalendarEventKind.Loading) {
            return <Spin aria-label="Загрузка бронирований" />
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

        if (durationMinutes <= SHORT_BOOKING_MINUTES) {
            return (
                <div className={styles.eventBody}>
                    <span className="visually-hidden">{timeText}</span>
                    {title}
                </div>
            )
        }

        return (
            <div className={styles.eventBody}>
                <span className={styles.eventTime}>
                    {timeText} {event.extendedProps.isSaving ? <Spin size="small" /> : null}
                </span>
                {title}
            </div>
        )
    }

    useEffect(() => {
        const container = containerRef.current
        const frame = requestAnimationFrame(() => container && scrollToDate(container, dates, scrollDate))

        return () => cancelAnimationFrame(frame)
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `dates` is derived from `range.from` and `range.to`
    }, [range.from, range.to, scrollDate])

    return (
        <div
            ref={containerRef}
            className={styles.container}
            onPointerMove={handlePointerMove}
            onPointerLeave={clearHoverLine}
            onPointerDown={clearHoverLine}
            onScrollCapture={clearHoverLine}
        >
            <EventCalendar
                ref={calendarRef}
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
                nowIndicator
                editable={false}
                eventStartEditable
                eventDurationEditable={false}
                longPressDelay={400}
                eventLongPressDelay={400}
                dragScroll
                events={events}
                eventContent={renderEventContent}
                dateClick={handleDateClick}
                eventClick={handleEventClick}
                dragConstraint={handleDragConstraint}
                eventDrop={handleEventDrop}
            />
            {hoverLine ? (
                <div
                    className={styles.hoverLine}
                    style={{ top: hoverLine.top, left: hoverLine.left, width: hoverLine.width }}
                    aria-hidden
                />
            ) : null}
        </div>
    )
}
