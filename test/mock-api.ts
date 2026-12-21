import { createBookingHandlers } from '@/mock-server/handlers'
import { createBookingRepository } from '@/mock-server/repository'
import type { Booking, LocalDateTime } from '@/shared/types'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'

interface MockApiOptions {
    seed: Booking[]
    now: LocalDateTime
}

export const setupMockApi = ({ seed, now }: MockApiOptions) => {
    const server = setupServer()

    beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
    afterAll(() => server.close())
    afterEach(() => server.resetHandlers())

    beforeEach(() => {
        let nextId = 0
        const repository = createBookingRepository({
            storage: localStorage,
            createSeed: () => seed,
            createId: () => `new-${++nextId}`,
        })

        server.use(...createBookingHandlers({ repository, getNow: () => now, random: () => 0, latencyMs: 0 }))
    })

    return server
}
