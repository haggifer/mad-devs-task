import type { ApiError } from '@/client/api/api-error'
import type { Booking } from '@/shared/types'

export type BookingFormMode = 'create' | 'edit'

export interface BookingFormValues {
    date: string
    start: string
    end: string
    title?: string
}

export interface BookingFormRequest {
    key: number
    mode: BookingFormMode
    values: BookingFormValues
    original?: Booking
    error?: ApiError
}
