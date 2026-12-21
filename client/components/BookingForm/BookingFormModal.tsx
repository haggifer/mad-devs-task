'use client'

import { ApiErrorKind, toApiError, type ApiError } from '@/client/api/api-error'
import {
    getDeleteErrorMessage,
    getSaveErrorMessage,
    getSuggestionLabel,
    getViolationMessage,
} from '@/client/components/BookingForm/messages'
import { useStyles } from '@/client/components/BookingForm/styles'
import {
    END_DISABLED_TIME,
    END_LIMITS,
    fromPickerValue,
    shiftEnd,
    START_DISABLED_TIME,
    START_LIMITS,
    toPickerValue,
} from '@/client/components/BookingForm/time-options'
import { TimeStepper } from '@/client/components/BookingForm/TimeStepper'
import type { BookingFormMode, BookingFormRequest, BookingFormValues } from '@/client/components/BookingForm/types'
import { ConflictSwitch } from '@/client/components/ConflictSwitch'
import { useBookingMutations } from '@/client/hooks/useBookingMutations'
import { bookingsQueryOptions } from '@/client/hooks/useBookings'
import { TIME_STEP_MINUTES, TITLE_MAX_LENGTH } from '@/shared/constants'
import { createBookingFormSchema, getViolationField } from '@/shared/schemas'
import { getMonthRange, isDateString, isWeekend } from '@/shared/time'
import type { Booking, BookingInput, LocalDateTime, TimeSuggestion } from '@/shared/types'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { Alert, App, Button, DatePicker, Form, Input, Modal, Popconfirm, TimePicker } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useEffect, useId, useRef, useState } from 'react'
import { Controller, useForm, useWatch, type UseFormSetError } from 'react-hook-form'

interface IProps {
    request: BookingFormRequest
    now: LocalDateTime
    onClose: () => void
}

const DATE_FORMAT = 'YYYY-MM-DD'
const DISPLAY_DATE_FORMAT = 'dd, D MMMM YYYY'
const TITLES: Record<BookingFormMode, string> = { create: 'Новая бронь', edit: 'Бронь' }
const SCHEDULE_FIELDS: Array<keyof BookingFormValues> = ['date', 'start', 'end']
const TIME_PICKER_PROPS = {
    format: 'HH:mm',
    minuteStep: TIME_STEP_MINUTES,
    hideDisabledOptions: true,
    showNow: false,
    needConfirm: false,
    allowClear: false,
} as const

type ServerOperation = 'save' | 'delete'

interface ServerError {
    error: ApiError
    operation: ServerOperation
}

const NO_BOOKINGS: Booking[] = []

const applyViolations = (error: ApiError, setError: UseFormSetError<BookingFormValues>) => {
    for (const violation of error.violations) {
        setError(getViolationField(violation), { message: violation })
    }
}

export function BookingFormModal({ request, now, onClose }: IProps) {
    const { notification } = App.useApp()
    const { styles, cx } = useStyles()
    const formId = useId()
    const [mode, setMode] = useState(request.mode)
    const [serverError, setServerError] = useState<ServerError | null>(
        request.error ? { error: request.error, operation: 'save' } : null,
    )
    const bookingsRef = useRef(NO_BOOKINGS)

    const { createMutation, updateMutation, deleteMutation } = useBookingMutations()

    const original = mode === 'edit' ? request.original : undefined
    const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending

    const {
        control,
        handleSubmit,
        setError,
        setValue,
        getValues,
        trigger,
        formState: { isValid },
    } = useForm<BookingFormValues, unknown, BookingInput>({
        // The form's bookings load for whatever date it shows, after the form exists, so the resolver reads the
        // latest ones at the moment it validates.
        resolver: (values, context, options) =>
            zodResolver(createBookingFormSchema({ now, bookings: bookingsRef.current, original }))(
                values,
                context,
                options,
            ),
        defaultValues: request.values,
        mode: 'onChange',
    })

    const date = useWatch({ control, name: 'date' })
    const { data: bookings = NO_BOOKINGS } = useQuery(
        bookingsQueryOptions(getMonthRange(isDateString(date) ? date : now.date)),
    )

    const isDateDisabled = (value: Dayjs) => {
        const day = value.format(DATE_FORMAT)

        return isWeekend(day) || day < now.date
    }

    const revalidateSchedule = () => void trigger(SCHEDULE_FIELDS)

    const handleScheduleChange = (value: string, onChange: (value: string) => void) => {
        onChange(value)
        revalidateSchedule()
        setServerError(null)
    }

    const handleApplySuggestion = (suggestion: TimeSuggestion) => {
        const { start, end } = getValues()

        setValue('date', suggestion.date)
        setValue('start', suggestion.start)
        setValue('end', shiftEnd(start, suggestion.start, end))
        revalidateSchedule()
        setServerError(null)
    }

    const handleRecreate = () => {
        setMode('create')
        setServerError(null)
    }

    const handleSaveError = (error: unknown) => {
        const apiError = toApiError(error)

        applyViolations(apiError, setError)
        setServerError({ error: apiError, operation: 'save' })
    }

    const handleValidSubmit = async (input: BookingInput) => {
        setServerError(null)

        try {
            if (original) {
                await updateMutation.mutateAsync({ id: original.id, input })
            } else {
                await createMutation.mutateAsync(input)
            }

            notification.success({ title: original ? 'Бронь изменена' : 'Бронь создана' })
            onClose()
        } catch (error) {
            handleSaveError(error)
        }
    }

    const handleDelete = async () => {
        if (!original) {
            return
        }

        try {
            await deleteMutation.mutateAsync(original.id)
            notification.success({ title: 'Бронь удалена' })
            onClose()
        } catch (error) {
            const apiError = toApiError(error)

            if (apiError.kind === ApiErrorKind.NotFound) {
                notification.info({ title: 'Бронь уже удалили' })
                onClose()

                return
            }

            setServerError({ error: apiError, operation: 'delete' })
        }
    }

    const renderErrorAction = ({ error, operation }: ServerError) => {
        if (operation === 'delete') {
            return null
        }

        if (error.kind === ApiErrorKind.Conflict && error.suggestion) {
            const suggestion = error.suggestion

            return (
                <Button size="small" onClick={() => handleApplySuggestion(suggestion)}>
                    {getSuggestionLabel(suggestion, getValues('date'))}
                </Button>
            )
        }

        if (error.kind === ApiErrorKind.NotFound && mode === 'edit') {
            return (
                <Button size="small" onClick={handleRecreate}>
                    Создать новую с этими данными
                </Button>
            )
        }

        return null
    }

    useEffect(() => {
        bookingsRef.current = bookings
        void trigger(SCHEDULE_FIELDS)
    }, [bookings, trigger])

    const footer = [
        ...(original
            ? [
                  <Popconfirm
                      key="delete"
                      title="Удалить бронь?"
                      okText="Удалить"
                      cancelText="Отмена"
                      okButtonProps={{ danger: true }}
                      onConfirm={handleDelete}
                  >
                      <Button danger disabled={isPending} loading={deleteMutation.isPending}>
                          Удалить
                      </Button>
                  </Popconfirm>,
              ]
            : []),
        <Button key="cancel" disabled={isPending} onClick={onClose}>
            Отмена
        </Button>,
        <Button
            key="submit"
            type="primary"
            htmlType="submit"
            form={formId}
            disabled={isPending || !isValid}
            loading={createMutation.isPending || updateMutation.isPending}
        >
            Сохранить
        </Button>,
    ]

    return (
        <Modal
            open
            title={TITLES[mode]}
            footer={footer}
            closable={!isPending}
            keyboard={!isPending}
            mask={{ closable: !isPending }}
            onCancel={onClose}
        >
            <Form layout="vertical" component={false}>
                <form id={formId} className={styles.form} noValidate onSubmit={handleSubmit(handleValidSubmit)}>
                    {serverError ? (
                        <Alert
                            className="mb-3"
                            type="error"
                            role="alert"
                            title={
                                serverError.operation === 'delete'
                                    ? getDeleteErrorMessage(serverError.error)
                                    : getSaveErrorMessage(serverError.error)
                            }
                            action={renderErrorAction(serverError)}
                        />
                    ) : null}
                    <Controller
                        control={control}
                        name="title"
                        render={({ field, fieldState }) => (
                            <Form.Item
                                label="Название"
                                htmlFor={`${formId}-title`}
                                validateStatus={fieldState.error ? 'error' : undefined}
                                help={fieldState.error ? 'Не длиннее 100 символов' : null}
                            >
                                <Input
                                    id={`${formId}-title`}
                                    placeholder="Без названия"
                                    maxLength={TITLE_MAX_LENGTH}
                                    showCount
                                    value={field.value ?? ''}
                                    onChange={field.onChange}
                                    onBlur={field.onBlur}
                                />
                            </Form.Item>
                        )}
                    />
                    <Controller
                        control={control}
                        name="date"
                        render={({ field, fieldState }) => (
                            <Form.Item
                                label="Дата"
                                htmlFor={`${formId}-date`}
                                validateStatus={fieldState.error ? 'error' : undefined}
                                help={fieldState.error ? getViolationMessage(fieldState.error.message ?? '') : null}
                            >
                                <DatePicker
                                    id={`${formId}-date`}
                                    className="w-100"
                                    allowClear={false}
                                    format={DISPLAY_DATE_FORMAT}
                                    disabledDate={isDateDisabled}
                                    value={field.value ? dayjs(field.value) : null}
                                    onChange={(value) =>
                                        handleScheduleChange(value ? value.format(DATE_FORMAT) : '', field.onChange)
                                    }
                                    onBlur={field.onBlur}
                                />
                            </Form.Item>
                        )}
                    />
                    <div className="d-flex gap-3">
                        <Controller
                            control={control}
                            name="start"
                            render={({ field, fieldState }) => (
                                <Form.Item
                                    className={styles.timeField}
                                    label="Начало"
                                    htmlFor={`${formId}-start`}
                                    validateStatus={fieldState.error ? 'error' : undefined}
                                    help={fieldState.error ? getViolationMessage(fieldState.error.message ?? '') : null}
                                >
                                    <TimePicker
                                        {...TIME_PICKER_PROPS}
                                        className={cx('w-100', styles.timeInput)}
                                        classNames={{ popup: { root: styles.timePopup } }}
                                        id={`${formId}-start`}
                                        disabledTime={START_DISABLED_TIME}
                                        suffix={
                                            <TimeStepper
                                                value={field.value}
                                                limits={START_LIMITS}
                                                label="Начало"
                                                onStep={(value) => handleScheduleChange(value, field.onChange)}
                                            />
                                        }
                                        value={toPickerValue(field.value)}
                                        onChange={(value) =>
                                            handleScheduleChange(fromPickerValue(value), field.onChange)
                                        }
                                        onBlur={field.onBlur}
                                    />
                                </Form.Item>
                            )}
                        />
                        <Controller
                            control={control}
                            name="end"
                            render={({ field, fieldState }) => (
                                <Form.Item
                                    className={styles.timeField}
                                    label="Окончание"
                                    htmlFor={`${formId}-end`}
                                    validateStatus={fieldState.error ? 'error' : undefined}
                                    help={fieldState.error ? getViolationMessage(fieldState.error.message ?? '') : null}
                                >
                                    <TimePicker
                                        {...TIME_PICKER_PROPS}
                                        className={cx('w-100', styles.timeInput)}
                                        classNames={{ popup: { root: styles.timePopup } }}
                                        id={`${formId}-end`}
                                        disabledTime={END_DISABLED_TIME}
                                        suffix={
                                            <TimeStepper
                                                value={field.value}
                                                limits={END_LIMITS}
                                                label="Окончание"
                                                onStep={(value) => handleScheduleChange(value, field.onChange)}
                                            />
                                        }
                                        value={toPickerValue(field.value)}
                                        onChange={(value) =>
                                            handleScheduleChange(fromPickerValue(value), field.onChange)
                                        }
                                        onBlur={field.onBlur}
                                    />
                                </Form.Item>
                            )}
                        />
                    </div>
                </form>
            </Form>
            <ConflictSwitch />
        </Modal>
    )
}
