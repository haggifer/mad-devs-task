export interface Booking {
    id: string
    date: string
    start: string
    end: string
    title?: string
}

export interface BookingInput {
    date: string
    start: string
    end: string
    title?: string
}

export interface LocalDateTime {
    date: string
    minutes: number
}

export interface DateRange {
    from: string
    to: string
}

export enum RuleViolation {
    InvalidFormat = 'INVALID_FORMAT',
    OffStep = 'OFF_STEP',
    OutsideWorkday = 'OUTSIDE_WORKDAY',
    StartNotBeforeEnd = 'START_NOT_BEFORE_END',
    TooShort = 'TOO_SHORT',
    TooLong = 'TOO_LONG',
    Weekend = 'WEEKEND',
    InPast = 'IN_PAST',
    EndInPast = 'END_IN_PAST',
    Finished = 'FINISHED',
    StartOverlap = 'START_OVERLAP',
    EndOverlap = 'END_OVERLAP',
}

export enum ApiErrorCode {
    Conflict = 'CONFLICT',
    NotFound = 'NOT_FOUND',
    Validation = 'VALIDATION',
}

export interface TimeSuggestion {
    date: string
    start: string
}

export interface ApiErrorBody {
    code: ApiErrorCode
    message: string
    violations?: RuleViolation[]
    suggestion?: TimeSuggestion | null
}
