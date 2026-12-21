import { bookingKeys, createBooking, deleteBooking, updateBooking } from '@/client/api/bookings'
import type { Booking, BookingInput } from '@/shared/types'
import { useMutation, useQueryClient, type UseMutationResult } from '@tanstack/react-query'

interface UpdateBookingVariables {
    id: string
    input: BookingInput
}

export interface UseBookingMutationsResult {
    createMutation: UseMutationResult<Booking, Error, BookingInput>
    updateMutation: UseMutationResult<Booking, Error, UpdateBookingVariables>
    deleteMutation: UseMutationResult<void, Error, string>
}

export function useBookingMutations(): UseBookingMutationsResult {
    const queryClient = useQueryClient()

    const invalidateBookings = () => queryClient.invalidateQueries({ queryKey: bookingKeys.all })

    const createMutation = useMutation({ mutationFn: createBooking, onSettled: invalidateBookings })
    const updateMutation = useMutation({
        mutationFn: ({ id, input }: UpdateBookingVariables) => updateBooking(id, input),
        onSettled: invalidateBookings,
    })
    const deleteMutation = useMutation({ mutationFn: deleteBooking, onSettled: invalidateBookings })

    return { createMutation, updateMutation, deleteMutation }
}
