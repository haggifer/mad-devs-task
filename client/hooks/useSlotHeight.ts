import { useEffect, useState, type RefObject } from 'react'

interface SlotHeightLimits {
    slotCount: number
    minRem: number
    maxRem: number
}

const DEFAULT_SLOT_HEIGHT_PX = 22

const getRootFontSize = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

const getFreeHeight = (container: HTMLElement) => {
    const main = container.querySelector<HTMLElement>('.ec-main')
    const header = container.querySelector<HTMLElement>('.ec-header')

    const body = container.querySelector<HTMLElement>('.ec-body')
    const scrollbarHeight = main ? main.offsetHeight - main.clientHeight : 0
    const bodyPadding = body
        ? Number.parseFloat(getComputedStyle(body).paddingTop) + Number.parseFloat(getComputedStyle(body).paddingBottom)
        : 0

    return container.clientHeight - (header?.offsetHeight ?? 0) - scrollbarHeight - bodyPadding
}

const computeSlotHeight = (container: HTMLElement, { slotCount, minRem, maxRem }: SlotHeightLimits) => {
    const rem = getRootFontSize()

    return Math.floor(Math.min(Math.max(getFreeHeight(container) / slotCount, minRem * rem), maxRem * rem))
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
