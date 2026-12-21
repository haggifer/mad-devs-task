import { getRuleViolations, type RuleContext } from '@/shared/booking-rules'
import { TITLE_MAX_LENGTH } from '@/shared/constants'
import { RuleViolation, type BookingInput } from '@/shared/types'
import { z } from 'zod'

type BookingField = keyof BookingInput

const VIOLATION_FIELDS: Record<RuleViolation, BookingField> = {
    [RuleViolation.InvalidFormat]: 'date',
    [RuleViolation.Weekend]: 'date',
    [RuleViolation.Finished]: 'date',
    [RuleViolation.OffStep]: 'start',
    [RuleViolation.OutsideWorkday]: 'start',
    [RuleViolation.InPast]: 'start',
    [RuleViolation.StartOverlap]: 'start',
    [RuleViolation.StartNotBeforeEnd]: 'end',
    [RuleViolation.TooShort]: 'end',
    [RuleViolation.TooLong]: 'end',
    [RuleViolation.EndInPast]: 'end',
    [RuleViolation.EndOverlap]: 'end',
}

const titleSchema = z
    .string()
    .trim()
    .max(TITLE_MAX_LENGTH)
    .transform((title) => title || undefined)

const bookingInputSchema = z.object({
    date: z.string(),
    start: z.string(),
    end: z.string(),
    title: titleSchema.optional(),
})

const bookingPatchSchema = bookingInputSchema.partial()

export const getViolationField = (violation: RuleViolation) => VIOLATION_FIELDS[violation]

export const parseBookingInput = (body: unknown): BookingInput | null => {
    const result = bookingInputSchema.safeParse(body)

    return result.success ? result.data : null
}

export const parseBookingPatch = (body: unknown): Partial<BookingInput> | null => {
    const result = bookingPatchSchema.safeParse(body)

    return result.success ? result.data : null
}

export const createBookingFormSchema = (context: RuleContext) =>
    bookingInputSchema.superRefine((input, ctx) => {
        for (const violation of getRuleViolations(input, context)) {
            ctx.addIssue({ code: 'custom', path: [getViolationField(violation)], message: violation })
        }
    })
