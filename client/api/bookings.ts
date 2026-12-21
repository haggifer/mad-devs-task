import { http } from '@/client/api/http'
import type { Booking, BookingInput, DateRange } from '@/shared/types'

export const bookingKeys = {
    all: ['bookings'] as const,
    range: ({ from, to }: DateRange) => [...bookingKeys.all, 'range', from, to] as const,
}

export const getBookings = async ({ from, to }: DateRange, signal?: AbortSignal): Promise<Booking[]> => {
    const response = await http.get<Booking[]>('/bookings', { params: { from, to }, signal })

    return response.data
}

export const createBooking = async (input: BookingInput): Promise<Booking> => {
    const response = await http.post<Booking>('/bookings', input)

    return response.data
}

// A PATCH keeps every field it leaves out, so an absent title must still be sent to clear the stored one.
export const updateBooking = async (id: string, input: BookingInput): Promise<Booking> => {
    const response = await http.patch<Booking>(`/bookings/${encodeURIComponent(id)}`, {
        ...input,
        title: input.title ?? '',
    })

    return response.data
}

export const deleteBooking = async (id: string): Promise<void> => {
    await http.delete(`/bookings/${encodeURIComponent(id)}`)
}
