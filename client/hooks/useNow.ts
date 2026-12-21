import { toLocalDateTime } from '@/shared/time'
import type { LocalDateTime } from '@/shared/types'
import { useSyncExternalStore } from 'react'

const MS_PER_MINUTE = 60_000

let snapshot: LocalDateTime | null = null

const readNow = () => {
    snapshot = toLocalDateTime(new Date())
}

const subscribe = (onChange: () => void) => {
    let timer: ReturnType<typeof setTimeout>

    const scheduleTick = () => {
        timer = setTimeout(
            () => {
                readNow()
                onChange()
                scheduleTick()
            },
            MS_PER_MINUTE - (Date.now() % MS_PER_MINUTE),
        )
    }

    // Timers stall while the tab is hidden or the device sleeps, so the clock catches up as soon as it is visible.
    const handleVisibilityChange = () => {
        if (document.visibilityState !== 'visible') {
            return
        }

        clearTimeout(timer)
        readNow()
        onChange()
        scheduleTick()
    }

    readNow()
    scheduleTick()
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
        clearTimeout(timer)
        document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
}

const getSnapshot = () => snapshot

const getServerSnapshot = () => null

export function useNow(): LocalDateTime | null {
    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
