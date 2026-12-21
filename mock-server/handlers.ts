import type { BookingRepository } from '@/mock-server/repository'
import { getAvailableStarts, getRuleViolations, isBookingFinished } from '@/shared/booking-rules'
import { FORCE_CONFLICT_HEADER } from '@/shared/constants'
import { parseBookingInput, parseBookingPatch } from '@/shared/schemas'
import { isDateString, toMinutes } from '@/shared/time'
import {
    ApiErrorCode,
    RuleViolation,
    type ApiErrorBody,
    type Booking,
    type BookingInput,
    type DateRange,
    type LocalDateTime,
} from '@/shared/types'
import { delay } from 'msw'
import { http, HttpResponse } from 'msw/http'

interface HandlerOptions {
    repository: BookingRepository
    getNow: () => LocalDateTime
    random: () => number
    latencyMs: number
}

interface SaveRequest {
    input: BookingInput
    original?: Booking
    isConflictForced: boolean
}

const BOOKINGS_PATH = '/api/bookings'
const BOOKING_PATH = '/api/bookings/:id'
const OVERLAP_VIOLATIONS = new Set([RuleViolation.StartOverlap, RuleViolation.EndOverlap])

const respondWithError = (status: number, body: ApiErrorBody) => HttpResponse.json(body, { status })

const respondNotFound = () => respondWithError(404, { code: ApiErrorCode.NotFound, message: 'Booking not found' })

const respondBadRequest = (message: string) => respondWithError(400, { code: ApiErrorCode.Validation, message })

const getDuration = (input: BookingInput) => toMinutes(input.end) - toMinutes(input.start)

const readJson = async (request: Request): Promise<unknown> => {
    try {
        return await request.json()
    } catch {
        return null
    }
}

const parseRange = (url: URL): DateRange | null => {
    const date = url.searchParams.get('date')
    const from = url.searchParams.get('from') ?? date
    const to = url.searchParams.get('to') ?? date

    if (!from || !to || !isDateString(from) || !isDateString(to) || from > to) {
        return null
    }

    return { from, to }
}

export const createBookingHandlers = ({ repository, getNow, random, latencyMs }: HandlerOptions) => {
    const getOthers = (date: string, excludeId?: string) =>
        repository.listDate(date).filter((booking) => booking.id !== excludeId)

    const getEarliestStartFrom = (input: BookingInput, excludeId?: string) => {
        const starts = getAvailableStarts(input.date, getDuration(input), {
            now: getNow(),
            bookings: getOthers(input.date, excludeId),
        })

        return starts.find((start) => start >= input.start) ?? null
    }

    const getRandomStart = (input: BookingInput, excludeId?: string) => {
        const starts = getAvailableStarts(input.date, getDuration(input), {
            now: getNow(),
            bookings: getOthers(input.date, excludeId),
        }).filter((start) => start !== input.start)

        return starts.length ? starts[Math.floor(random() * starts.length)] : null
    }

    const respondConflict = (suggestedStart: string | null) =>
        respondWithError(409, { code: ApiErrorCode.Conflict, message: 'The time is taken', suggestedStart })

    const getSaveError = ({ input, original, isConflictForced }: SaveRequest) => {
        const violations = getRuleViolations(input, {
            now: getNow(),
            bookings: repository.listDate(input.date),
            original,
        })
        const ruleViolations = violations.filter((violation) => !OVERLAP_VIOLATIONS.has(violation))

        if (ruleViolations.length) {
            return respondWithError(422, {
                code: ApiErrorCode.Validation,
                message: 'The booking breaks the booking rules',
                violations: ruleViolations,
            })
        }

        if (isConflictForced) {
            return respondConflict(getRandomStart(input, original?.id))
        }

        return violations.length ? respondConflict(getEarliestStartFrom(input, original?.id)) : null
    }

    const respondFinished = () =>
        respondWithError(422, {
            code: ApiErrorCode.Validation,
            message: 'A finished booking cannot be changed',
            violations: [RuleViolation.Finished],
        })

    return [
        http.get(BOOKINGS_PATH, async ({ request }) => {
            await delay(latencyMs)
            const range = parseRange(new URL(request.url))

            if (!range) {
                return respondBadRequest('Pass either date or from and to as YYYY-MM-DD')
            }

            return HttpResponse.json(repository.list(range))
        }),
        http.post(BOOKINGS_PATH, async ({ request }) => {
            await delay(latencyMs)
            const body = await readJson(request)
            const input = parseBookingInput(body)

            if (!input) {
                return respondBadRequest('The booking is malformed')
            }

            const isConflictForced = request.headers.has(FORCE_CONFLICT_HEADER)
            const error = getSaveError({ input, isConflictForced })

            return error ?? HttpResponse.json(repository.create(input), { status: 201 })
        }),
        http.patch(BOOKING_PATH, async ({ request, params }) => {
            await delay(latencyMs)
            const original = repository.get(String(params.id))
            const body = await readJson(request)
            const patch = parseBookingPatch(body)

            if (!original) {
                return respondNotFound()
            }

            if (!patch) {
                return respondBadRequest('The booking is malformed')
            }

            const { id, ...current } = original
            const input = { ...current, ...patch }
            const isConflictForced = request.headers.has(FORCE_CONFLICT_HEADER)
            const error = getSaveError({ input, original, isConflictForced })

            return error ?? HttpResponse.json(repository.update(id, input))
        }),
        http.delete(BOOKING_PATH, async ({ params }) => {
            await delay(latencyMs)
            const booking = repository.get(String(params.id))

            if (!booking) {
                return respondNotFound()
            }

            if (isBookingFinished(booking, getNow())) {
                return respondFinished()
            }

            repository.remove(booking.id)

            return new HttpResponse(null, { status: 204 })
        }),
    ]
}
