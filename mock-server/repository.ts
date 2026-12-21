import { isDateString, isTimeString } from '@/shared/time'
import type { Booking, BookingInput, DateRange } from '@/shared/types'
import { z } from 'zod'

interface RepositoryOptions {
    storage: Storage
    createSeed: () => Booking[]
    createId: () => string
}

export interface BookingRepository {
    list: (range: DateRange) => Booking[]
    listDate: (date: string) => Booking[]
    get: (id: string) => Booking | undefined
    create: (input: BookingInput) => Booking
    update: (id: string, input: BookingInput) => Booking
    remove: (id: string) => void
}

const STORAGE_KEY = 'mad-devs-task:bookings'

const storedBookingsSchema = z.array(
    z.object({
        id: z.string(),
        date: z.string().refine(isDateString),
        start: z.string().refine(isTimeString),
        end: z.string().refine(isTimeString),
        title: z.string().optional(),
    }),
)

const compareBookings = (a: Booking, b: Booking) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start)

const parseStored = (raw: string | null): Booking[] | null => {
    if (raw === null) {
        return null
    }

    try {
        const parsed = storedBookingsSchema.safeParse(JSON.parse(raw))

        return parsed.success ? parsed.data : null
    } catch {
        return null
    }
}

export const createBookingRepository = ({ storage, createSeed, createId }: RepositoryOptions): BookingRepository => {
    const save = (bookings: Booking[]) => storage.setItem(STORAGE_KEY, JSON.stringify(bookings))

    const load = () => {
        const stored = parseStored(storage.getItem(STORAGE_KEY))

        if (stored) {
            return stored
        }

        const seed = createSeed()
        save(seed)

        return seed
    }

    return {
        list: ({ from, to }) =>
            load()
                .filter((booking) => booking.date >= from && booking.date <= to)
                .sort(compareBookings),
        listDate: (date) =>
            load()
                .filter((booking) => booking.date === date)
                .sort(compareBookings),
        get: (id) => load().find((booking) => booking.id === id),
        create: (input) => {
            const booking = { ...input, id: createId() }
            save([...load(), booking])

            return booking
        },
        update: (id, input) => {
            const booking = { ...input, id }
            save(load().map((existing) => (existing.id === id ? booking : existing)))

            return booking
        },
        remove: (id) => save(load().filter((booking) => booking.id !== id)),
    }
}
