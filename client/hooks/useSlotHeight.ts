import { useEffect, useState, type RefObject } from 'react'

interface SlotHeightLimits {
    slotCount: number
    minRem: number
    maxRem: number
}

const DEFAULT_SLOT_HEIGHT_PX = 22

const getRootFontSize = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

const getHeaderHeight = (container: HTMLElement) =>
    container.querySelector<HTMLElement>('.ec-header')?.getBoundingClientRect().height ?? 0

const computeSlotHeight = (container: HTMLElement, { slotCount, minRem, maxRem }: SlotHeightLimits) => {
    const rem = getRootFontSize()
    const freeHeight = container.clientHeight - getHeaderHeight(container)

    return Math.round(Math.min(Math.max(freeHeight / slotCount, minRem * rem), maxRem * rem))
}

// EventCalendar positions events in pixels from its numeric `slotHeight` option, so the row height that fills the
// free space has to be measured here; CSS alone can't stretch its rows.
export function useSlotHeight(containerRef: RefObject<HTMLElement | null>, limits: SlotHeightLimits): number {
    const [slotHeight, setSlotHeight] = useState(DEFAULT_SLOT_HEIGHT_PX)
    const { slotCount, minRem, maxRem } = limits

    useEffect(() => {
        const container = containerRef.current

        if (!container) {
            return
        }

        const update = () => setSlotHeight(computeSlotHeight(container, { slotCount, minRem, maxRem }))
        const observer = new ResizeObserver(update)

        observer.observe(container)
        update()

        return () => observer.disconnect()
    }, [containerRef, slotCount, minRem, maxRem])

    return slotHeight
}
