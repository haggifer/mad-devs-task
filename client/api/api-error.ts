import { ApiErrorCode, type ApiErrorBody, type RuleViolation, type TimeSuggestion } from '@/shared/types'
import { isAxiosError } from 'axios'

export enum ApiErrorKind {
    Conflict = 'conflict',
    NotFound = 'not-found',
    Validation = 'validation',
    Network = 'network',
    Unknown = 'unknown',
}

interface ApiErrorDetails {
    status?: number
    violations?: RuleViolation[]
    suggestion?: TimeSuggestion | null
}

const KIND_BY_CODE: Record<ApiErrorCode, ApiErrorKind> = {
    [ApiErrorCode.Conflict]: ApiErrorKind.Conflict,
    [ApiErrorCode.NotFound]: ApiErrorKind.NotFound,
    [ApiErrorCode.Validation]: ApiErrorKind.Validation,
}

export class ApiError extends Error {
    readonly kind: ApiErrorKind
    readonly status?: number
    readonly violations: RuleViolation[]
    readonly suggestion: TimeSuggestion | null

    constructor(kind: ApiErrorKind, message: string, details: ApiErrorDetails = {}) {
        super(message)
        this.name = 'ApiError'
        this.kind = kind
        this.status = details.status
        this.violations = details.violations ?? []
        this.suggestion = details.suggestion ?? null
    }

    get isTransient() {
        return this.kind === ApiErrorKind.Network || (this.status ?? 0) >= 500
    }
}

const isApiErrorBody = (value: unknown): value is ApiErrorBody =>
    typeof value === 'object' && value !== null && 'code' in value && Object.hasOwn(KIND_BY_CODE, String(value.code))

export const toApiError = (error: unknown): ApiError => {
    if (error instanceof ApiError) {
        return error
    }

    if (!isAxiosError(error)) {
        return new ApiError(ApiErrorKind.Unknown, error instanceof Error ? error.message : String(error))
    }

    if (!error.response) {
        return new ApiError(ApiErrorKind.Network, error.message)
    }

    const { status, data } = error.response

    if (!isApiErrorBody(data)) {
        return new ApiError(ApiErrorKind.Unknown, `Request failed with status ${status}`, { status })
    }

    return new ApiError(KIND_BY_CODE[data.code], data.message, {
        status,
        violations: data.violations,
        suggestion: data.suggestion,
    })
}
