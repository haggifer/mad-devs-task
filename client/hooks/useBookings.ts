import { toApiError, type ApiError } from '@/client/api/api-error'
import { bookingKeys, getBookings } from '@/client/api/bookings'
import type { Booking, DateRange } from '@/shared/types'
import { queryOptions, useQuery } from '@tanstack/react-query'

export interface UseBookingsResult {
    bookings: Booking[]
    isLoading: boolean
    loadError: ApiError | null
    refreshError: ApiError | null
    refetch: () => void
}

const REFRESH_INTERVAL_MS = 60_000

export const bookingsQueryOptions = (range: DateRange) =>
    queryOptions({
        queryKey: bookingKeys.range(range),
        queryFn: ({ signal }) => getBookings(range, signal),
        staleTime: REFRESH_INTERVAL_MS,
        refetchInterval: REFRESH_INTERVAL_MS,
    })

export function useBookings(range: DateRange): UseBookingsResult {
    const { data, error, isPending, refetch } = useQuery(bookingsQueryOptions(range))

    const apiError = error ? toApiError(error) : null

    return {
        bookings: data ?? [],
        isLoading: isPending && !error,
        loadError: data ? null : apiError,
        refreshError: data ? apiError : null,
        refetch: () => void refetch(),
    }
}
