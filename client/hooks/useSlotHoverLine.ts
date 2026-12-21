import { WORKDAY_START_MINUTES } from '@/shared/constants'
import type { Calendar } from '@event-calendar/react'
import { useState, type PointerEvent, type RefObject } from 'react'

interface HoverLine {
    key: string
    top: number
    left: number
    width: number
}

interface SlotHoverLineOptions {
    containerRef: RefObject<HTMLElement | null>
    calendarRef: RefObject<Calendar | null>
    slotHeight: number
    slotMinutes: number
    canCreateAt: (date: Date) => boolean
}

export interface UseSlotHoverLineResult {
    hoverLine: HoverLine | null
    handlePointerMove: (event: PointerEvent<HTMLElement>) => void
    clearHoverLine: () => void
}

const NO_LINE_TARGETS = '.ec-event.is-booking, .ec-header, .ec-sidebar'

const getVisibleBounds = (container: HTMLElement, dayEl: HTMLElement) => {
    const main = container.querySelector<HTMLElement>('.ec-main')
    const sidebar = container.querySelector<HTMLElement>('.ec-body .ec-sidebar')
    const day = dayEl.getBoundingClientRect()
    const left = Math.max(day.left, sidebar?.getBoundingClientRect().right ?? day.left)
    const right = Math.min(day.right, main ? main.getBoundingClientRect().left + main.clientWidth : day.right)

    return { day, left, right }
}

// EventCalendar reports no hover position, so the line is placed from the pointer through its `dateFromPoint`.
export function useSlotHoverLine({
    containerRef,
    calendarRef,
    slotHeight,
    slotMinutes,
    canCreateAt,
}: SlotHoverLineOptions): UseSlotHoverLineResult {
    const [hoverLine, setHoverLine] = useState<HoverLine | null>(null)

    const clearHoverLine = () => setHoverLine(null)

    const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
        const container = containerRef.current
        const isOverBlocker = (event.target as HTMLElement).closest(NO_LINE_TARGETS)
        const info =
            container && event.pointerType === 'mouse' && !isOverBlocker
                ? calendarRef.current?.dateFromPoint(event.clientX, event.clientY)
                : null

        if (!container || !info || info.allDay || !canCreateAt(info.date)) {
            setHoverLine(null)

            return
        }

        const minutes = info.date.getHours() * 60 + info.date.getMinutes() - WORKDAY_START_MINUTES
        const { day, left, right } = getVisibleBounds(container, info.dayEl)
        const containerRect = container.getBoundingClientRect()
        const key = `${info.dateStr}-${Math.round(left)}`

        if (hoverLine?.key === key) {
            return
        }

        setHoverLine({
            key,
            top: day.top - containerRect.top + (minutes / slotMinutes) * slotHeight,
            left: left - containerRect.left,
            width: Math.max(right - left, 0),
        })
    }

    return { hoverLine, handlePointerMove, clearHoverLine }
}
