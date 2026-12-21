import { createBookingHandlers } from '@/mock-server/handlers'
import { createBookingRepository } from '@/mock-server/repository'
import { generateSampleBookings } from '@/mock-server/seed'
import { toDateString, toLocalDateTime } from '@/shared/time'
import { setupWorker } from 'msw/browser'

const LATENCY_MS = 400

let started: Promise<void> | null = null

const createWorker = () => {
    const repository = createBookingRepository({
        storage: localStorage,
        createSeed: () => generateSampleBookings(toDateString(new Date())),
        createId: () => crypto.randomUUID(),
    })

    return setupWorker(
        ...createBookingHandlers({
            repository,
            getNow: () => toLocalDateTime(new Date()),
            random: Math.random,
            latencyMs: LATENCY_MS,
        }),
    )
}

export const startMockApi = () => {
    started ??= createWorker()
        .start({ onUnhandledFrame: 'bypass', quiet: true })
        .then(() => undefined)

    return started
}
