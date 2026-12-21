import { ApiErrorKind, type ApiError } from '@/client/api/api-error'
import {
    MAX_DURATION_MINUTES,
    MIN_DURATION_MINUTES,
    SUGGESTION_SEARCH_DAYS,
    TIME_STEP_MINUTES,
} from '@/shared/constants'
import { RuleViolation, type TimeSuggestion } from '@/shared/types'

export const VIOLATION_MESSAGES: Record<RuleViolation, string> = {
    [RuleViolation.InvalidFormat]: 'Укажите дату и время',
    [RuleViolation.OffStep]: `Время выбирается с шагом ${TIME_STEP_MINUTES} минут`,
    [RuleViolation.OutsideWorkday]: 'Бронь должна быть в пределах рабочего дня, 09:00–18:00',
    [RuleViolation.StartNotBeforeEnd]: 'Окончание должно быть позже начала',
    [RuleViolation.TooShort]: `Бронь не может быть короче ${MIN_DURATION_MINUTES} минут`,
    [RuleViolation.TooLong]: `Бронь не может быть длиннее ${MAX_DURATION_MINUTES / 60} часов`,
    [RuleViolation.Weekend]: 'В выходные переговорная не бронируется',
    [RuleViolation.InPast]: 'Нельзя бронировать прошедшее время',
    [RuleViolation.EndInPast]: 'Окончание должно быть позже текущего времени',
    [RuleViolation.Finished]: 'Завершённую бронь нельзя изменить',
    [RuleViolation.StartOverlap]: 'Уже занято',
    [RuleViolation.EndOverlap]: 'Уже занято',
}

const SUGGESTION_DATE_FORMAT = new Intl.DateTimeFormat('ru', { weekday: 'short', day: 'numeric', month: 'long' })
const SUGGESTION_BUTTON_DATE_FORMAT = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' })

const NETWORK_ERROR_MESSAGE = 'Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.'

const formatDate = (format: Intl.DateTimeFormat, date: string) => format.format(new Date(`${date}T00:00:00`))

export const getViolationMessage = (value: string) =>
    Object.hasOwn(VIOLATION_MESSAGES, value) ? VIOLATION_MESSAGES[value as RuleViolation] : value

export const getSuggestionLabel = ({ date, start }: TimeSuggestion, currentDate: string) =>
    date === currentDate
        ? `Перенести на ${start}`
        : `Перенести на ${formatDate(SUGGESTION_BUTTON_DATE_FORMAT, date)}, ${start}`

export const getSaveErrorMessage = (error: ApiError) => {
    switch (error.kind) {
        case ApiErrorKind.Conflict:
            return error.suggestion
                ? `Это время уже занято. Ближайшее свободное начало — ${formatDate(SUGGESTION_DATE_FORMAT, error.suggestion.date)}, ${error.suggestion.start}.`
                : `Это время уже занято, и свободного времени такой длительности нет в ближайшие ${SUGGESTION_SEARCH_DAYS} дней.`
        case ApiErrorKind.NotFound:
            return 'Эту бронь уже удалили.'
        case ApiErrorKind.Validation:
            return 'Бронь не соответствует правилам. Проверьте поля формы.'
        case ApiErrorKind.Network:
            return NETWORK_ERROR_MESSAGE
        default:
            return 'Не удалось сохранить бронь. Попробуйте ещё раз.'
    }
}

export const getDeleteErrorMessage = (error: ApiError) => {
    switch (error.kind) {
        case ApiErrorKind.Validation:
            return 'Завершённую бронь нельзя удалить.'
        case ApiErrorKind.Network:
            return NETWORK_ERROR_MESSAGE
        default:
            return 'Не удалось удалить бронь. Попробуйте ещё раз.'
    }
}
