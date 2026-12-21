import { createBookingHandlers } from '@/mock-server/handlers'
import { createBookingRepository } from '@/mock-server/repository'
import { generateSampleBookings } from '@/mock-server/seed'
import { toDateString, toLocalDateTime } from '@/shared/time'
import { setupWorker } from 'msw/browser'

const LATENCY_MS = 400

export const startMockApi = async () => {
    const repository = createBookingRepository({
        storage: localStorage,
        createSeed: () => generateSampleBookings(toDateString(new Date())),
        createId: () => crypto.randomUUID(),
    })
    const worker = setupWorker(
        ...createBookingHandlers({
            repository,
            getNow: () => toLocalDateTime(new Date()),
            random: Math.random,
            latencyMs: LATENCY_MS,
        }),
    )

    await worker.start({ onUnhandledFrame: 'bypass', quiet: true })
}
