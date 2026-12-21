'use client'

import { toApiError } from '@/client/api/api-error'
import { BookingCalendar } from '@/client/components/BookingCalendar/BookingCalendar'
import { BookingFormModal } from '@/client/components/BookingForm/BookingFormModal'
import type { BookingFormRequest, BookingFormValues } from '@/client/components/BookingForm/types'
import {
    getFirstFreeValues,
    getSearchRange,
    getSlotValues,
    isSlotBookable,
} from '@/client/components/BookingPage/booking-defaults'
import { BookingToolbar } from '@/client/components/BookingPage/BookingToolbar'
import { useStyles } from '@/client/components/BookingPage/styles'
import { useBookingMutations } from '@/client/hooks/useBookingMutations'
import { bookingsQueryOptions, useBookings } from '@/client/hooks/useBookings'
import { useNow } from '@/client/hooks/useNow'
import { getRuleViolations, isBookingFinished } from '@/shared/booking-rules'
import { getMonthRange, getMonthStart, isDateString } from '@/shared/time'
import type { Booking, BookingInput, LocalDateTime } from '@/shared/types'
import { usePrefetchQuery } from '@tanstack/react-query'
import { Alert, App, Button } from 'antd'
import { useState } from 'react'

interface IProps {
    now: LocalDateTime
}

type BookingTimes = Omit<BookingInput, 'title'>

const DATE_PARAM = 'date'
const FINISHED_NOTICE_KEY = 'finished-booking'

// A month view and its neighbours reach past the shown month, and dates outside years 0–9999 are written with six
// digits, which the date helpers can't read back.
const MIN_URL_DATE = '1000-01-01'
const MAX_URL_DATE = '9998-12-31'

const readUrlDate = () => {
    const date = new URLSearchParams(window.location.search).get(DATE_PARAM)

    return date && isDateString(date) && date >= MIN_URL_DATE && date <= MAX_URL_DATE ? date : null
}

const writeUrlDate = (date: string) => {
    const url = new URL(window.location.href)
    url.searchParams.set(DATE_PARAM, date)
    window.history.replaceState(null, '', url)
}

const toFormValues = (booking: Booking): BookingFormValues => ({
    date: booking.date,
    start: booking.start,
    end: booking.end,
    title: booking.title ?? '',
})

const isSameSpot = (booking: Booking, times: BookingTimes) =>
    booking.date === times.date && booking.start === times.start && booking.end === times.end

const applyPendingMoves = (bookings: Booking[], moves: Record<string, BookingTimes>) =>
    bookings.map((booking) => (moves[booking.id] ? { ...booking, ...moves[booking.id] } : booking))

const BookingScreen = ({ now }: IProps) => {
    const { notification } = App.useApp()
    const { styles, cx } = useStyles()
    const [selectedDate, setSelectedDate] = useState(() => readUrlDate() ?? now.date)
    const [scrollRequest, setScrollRequest] = useState(0)
    const [formRequest, setFormRequest] = useState<BookingFormRequest | null>(null)
    const [pendingMoves, setPendingMoves] = useState<Record<string, BookingTimes>>({})

    const range = getMonthRange(selectedDate)
    const { bookings, isLoading, loadError, refreshError, refetch } = useBookings(range)
    const { bookings: upcomingBookings } = useBookings(getSearchRange(now.date))
    usePrefetchQuery(bookingsQueryOptions(getMonthRange(getMonthStart(selectedDate, -1))))
    usePrefetchQuery(bookingsQueryOptions(getMonthRange(getMonthStart(selectedDate, 1))))
    const { updateMutation } = useBookingMutations()

    const shownBookings = applyPendingMoves(bookings, pendingMoves)

    const openForm = (request: Omit<BookingFormRequest, 'key'>) => setFormRequest({ ...request, key: Date.now() })

    const handleDateChange = (date: string) => {
        setSelectedDate(date)
        setScrollRequest((request) => request + 1)
        writeUrlDate(date)
    }

    const handleMonthChange = (offset: number) => {
        const monthStart = getMonthStart(selectedDate, offset)

        handleDateChange(monthStart === getMonthStart(now.date) ? now.date : monthStart)
    }

    const handleSlotClick = (date: string, start: string) => {
        if (isSlotBookable(date, start, now)) {
            openForm({ mode: 'create', values: getSlotValues(date, start) })
        }
    }

    const handleBookingClick = (booking: Booking) => {
        if (isBookingFinished(booking, now)) {
            notification.info({ title: 'Завершённую бронь нельзя изменить', key: FINISHED_NOTICE_KEY })

            return
        }

        openForm({ mode: 'edit', values: toFormValues(booking), original: booking })
    }

    const canDrop = (booking: Booking, times: BookingTimes) =>
        getRuleViolations({ ...times, title: booking.title }, { now, bookings: shownBookings, original: booking })
            .length === 0

    const clearPendingMove = (id: string) =>
        setPendingMoves((moves) => Object.fromEntries(Object.entries(moves).filter(([key]) => key !== id)))

    const handleBookingDrop = async (booking: Booking, times: BookingTimes) => {
        const input = { ...times, title: booking.title }

        if (isSameSpot(booking, times)) {
            return
        }

        setPendingMoves((moves) => ({ ...moves, [booking.id]: times }))

        try {
            await updateMutation.mutateAsync({ id: booking.id, input })
        } catch (error) {
            openForm({
                mode: 'edit',
                values: { ...times, title: booking.title ?? '' },
                original: booking,
                error: toApiError(error),
            })
        } finally {
            clearPendingMove(booking.id)
        }
    }

    return (
        <main className={cx('d-flex flex-column flex-grow-1 gap-3', styles.page)}>
            <BookingToolbar
                selectedDate={selectedDate}
                today={now.date}
                onDateChange={handleDateChange}
                onMonthChange={handleMonthChange}
                onCreate={() => openForm({ mode: 'create', values: getFirstFreeValues(now, upcomingBookings) })}
            />
            {loadError ? (
                <Alert
                    type="error"
                    role="alert"
                    title="Не удалось загрузить бронирования"
                    action={
                        <Button size="small" onClick={refetch}>
                            Повторить
                        </Button>
                    }
                />
            ) : null}
            {refreshError ? (
                <Alert type="warning" title="Не удалось обновить бронирования, показаны последние загруженные" />
            ) : null}
            <BookingCalendar
                range={range}
                bookings={shownBookings}
                now={now}
                isLoading={isLoading}
                savingIds={Object.keys(pendingMoves)}
                isLocked={Object.keys(pendingMoves).length > 0}
                scrollDate={selectedDate}
                scrollRequest={scrollRequest}
                onSlotClick={handleSlotClick}
                onBookingClick={handleBookingClick}
                onBookingDrop={(booking, times) => void handleBookingDrop(booking, times)}
                canDrop={canDrop}
            />
            {formRequest ? (
                <BookingFormModal
                    key={formRequest.key}
                    request={formRequest}
                    now={now}
                    onClose={() => setFormRequest(null)}
                />
            ) : null}
        </main>
    )
}

export function BookingPage() {
    const now = useNow()

    return now ? <BookingScreen now={now} /> : null
}
