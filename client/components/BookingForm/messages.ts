import { ApiErrorKind, type ApiError } from '@/client/api/api-error'
import { MAX_DURATION_MINUTES, MIN_DURATION_MINUTES, TIME_STEP_MINUTES } from '@/shared/constants'
import { RuleViolation } from '@/shared/types'

export const VIOLATION_MESSAGES: Record<RuleViolation, string> = {
    [RuleViolation.InvalidFormat]: 'Укажите дату и время',
    [RuleViolation.OffStep]: `Время выбирается с шагом ${TIME_STEP_MINUTES} минут`,
    [RuleViolation.OutsideWorkday]: 'Бронь должна быть в пределах рабочего дня, 09:00–18:00',
    [RuleViolation.StartNotBeforeEnd]: 'Окончание должно быть позже начала',
    [RuleViolation.TooShort]: `Бронь не может быть короче ${MIN_DURATION_MINUTES} минут`,
    [RuleViolation.TooLong]: `Бронь не может быть длиннее ${MAX_DURATION_MINUTES / 60} часов`,
    [RuleViolation.Weekend]: 'В выходные переговорная не бронируется',
    [RuleViolation.InPast]: 'Нельзя бронировать прошедшее время',
    [RuleViolation.Finished]: 'Завершённую бронь нельзя изменить',
    [RuleViolation.StartOverlap]: 'Уже занято',
    [RuleViolation.EndOverlap]: 'Уже занято',
}

export const getViolationMessage = (value: string) =>
    Object.hasOwn(VIOLATION_MESSAGES, value) ? VIOLATION_MESSAGES[value as RuleViolation] : value

export const getSaveErrorMessage = (error: ApiError) => {
    switch (error.kind) {
        case ApiErrorKind.Conflict:
            return error.suggestedStart
                ? `Это время уже занято. Ближайшее свободное начало — ${error.suggestedStart}.`
                : 'Это время уже занято, и в этот день не осталось свободного времени такой длительности.'
        case ApiErrorKind.NotFound:
            return 'Эту бронь уже удалили.'
        case ApiErrorKind.Validation:
            return 'Бронь не соответствует правилам. Проверьте поля формы.'
        case ApiErrorKind.Network:
            return 'Нет связи с сервером. Проверьте подключение и попробуйте ещё раз.'
        default:
            return 'Не удалось сохранить бронь. Попробуйте ещё раз.'
    }
}
