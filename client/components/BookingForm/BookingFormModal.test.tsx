import { createBooking } from '@/client/api/bookings'
import { BookingFormModal } from '@/client/components/BookingForm/BookingFormModal'
import type { BookingFormRequest } from '@/client/components/BookingForm/types'
import { useDemoStore } from '@/client/contexts/stores/demoStore'
import type { Booking, BookingInput, LocalDateTime } from '@/shared/types'
import { setupMockApi } from '@/test/mock-api'
import { renderWithProviders } from '@/test/render'
import type { QueryClient } from '@tanstack/react-query'
import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const NOW: LocalDateTime = { date: '2026-12-21', minutes: 600 }
const EXISTING: Booking = { id: 'tue', date: '2026-12-22', start: '10:00', end: '11:00', title: 'Sync' }
const FINISHED: Booking = { id: 'old', date: '2026-12-18', start: '09:00', end: '10:00' }

setupMockApi({ seed: [EXISTING, FINISHED], now: NOW })

const renderForm = (request: Omit<BookingFormRequest, 'key'>) => {
    const onClose = vi.fn()
    const result = renderWithProviders(
        <BookingFormModal request={{ ...request, key: 1 }} now={NOW} onClose={onClose} />,
    )

    return { ...result, onClose }
}

// Books time on the server after the form has loaded its bookings, so only the server knows about the clash.
const addUnseenBooking = async (queryClient: QueryClient, input: BookingInput) => {
    await vi.waitFor(() => expect(queryClient.isFetching()).toBe(0))
    await createBooking(input)
}

const getFieldLabel = (element: HTMLElement) => element.closest('.ant-form-item')?.querySelector('label')?.textContent

afterEach(() => useDemoStore.setState({ isConflictForced: false }))

describe('BookingFormModal', () => {
    it('saves a new booking and closes', async () => {
        const { user, onClose } = renderForm({
            mode: 'create',
            values: { date: '2026-12-22', start: '12:00', end: '13:00', title: '' },
        })

        await user.click(screen.getByRole('button', { name: 'Сохранить' }))

        await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    })

    it.each([
        ['12:00', '12:15', 'Бронь не может быть короче 30 минут'],
        ['10:45', '13:15', 'Бронь не может быть длиннее 2 часов'],
    ])('shows a broken rule at once and disables saving (%s–%s)', async (start, end, message) => {
        renderForm({ mode: 'create', values: { date: '2026-12-22', start, end, title: '' } })

        expect(await screen.findByText(message)).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled()
    })

    it.each([
        ['10:30', '11:30', ['Начало']],
        ['09:30', '10:30', ['Окончание']],
        ['10:15', '10:45', ['Начало', 'Окончание']],
    ])('shows a taken %s–%s under the field that is taken', async (start, end, takenFields) => {
        renderForm({ mode: 'create', values: { date: '2026-12-22', start, end, title: '' } })

        const messages = await screen.findAllByText('Уже занято')
        const fields = messages.map((message) => getFieldLabel(message))

        expect(fields).toEqual(takenFields)
        expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled()
    })

    it('keeps the entered values on a server conflict and applies the suggested start', async () => {
        const { user, queryClient, onClose } = renderForm({
            mode: 'create',
            values: { date: '2026-12-22', start: '12:30', end: '13:30', title: 'Planning' },
        })

        await addUnseenBooking(queryClient, { date: '2026-12-22', start: '12:00', end: '13:00' })
        await user.click(screen.getByRole('button', { name: 'Сохранить' }))
        const alert = await screen.findByRole('alert')

        expect(alert).toHaveTextContent('Ближайшее свободное начало — вт, 22 декабря, 13:00.')
        expect(screen.getByLabelText('Название')).toHaveValue('Planning')

        await user.click(within(alert).getByRole('button', { name: 'Перенести на 13:00' }))

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
        expect(screen.getByLabelText('Начало')).toHaveValue('13:00')
        expect(screen.getByLabelText('Окончание')).toHaveValue('14:00')
        expect(onClose).not.toHaveBeenCalled()
    })

    it('clears the server error once the schedule changes', async () => {
        const { user, queryClient } = renderForm({
            mode: 'create',
            values: { date: '2026-12-22', start: '12:30', end: '13:30', title: '' },
        })

        await addUnseenBooking(queryClient, { date: '2026-12-22', start: '12:00', end: '13:00' })
        await user.click(screen.getByRole('button', { name: 'Сохранить' }))
        await screen.findByRole('alert')
        await user.click(screen.getByRole('button', { name: 'Окончание: на 15 минут позже' }))

        expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('rejects the save while the conflict is forced and saves once it is off', async () => {
        useDemoStore.setState({ isConflictForced: true })
        const { user, onClose } = renderForm({
            mode: 'create',
            values: { date: '2026-12-22', start: '12:00', end: '13:00', title: '' },
        })

        await user.click(screen.getByRole('button', { name: 'Сохранить' }))
        expect(await screen.findByRole('alert')).toHaveTextContent('Это время уже занято')

        await user.click(screen.getByRole('switch'))
        await user.click(screen.getByRole('button', { name: 'Сохранить' }))

        await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    })

    it('offers to recreate a booking that was deleted meanwhile', async () => {
        const deleted: Booking = { id: 'gone', date: '2026-12-23', start: '09:00', end: '10:00' }
        const { user, onClose } = renderForm({
            mode: 'edit',
            values: { date: '2026-12-23', start: '09:00', end: '10:00', title: 'Gone' },
            original: deleted,
        })

        await user.click(screen.getByRole('button', { name: 'Сохранить' }))
        const alert = await screen.findByRole('alert')

        expect(alert).toHaveTextContent('Эту бронь уже удалили')

        await user.click(within(alert).getByRole('button', { name: 'Создать новую с этими данными' }))
        await user.click(screen.getByRole('button', { name: 'Сохранить' }))

        await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    })

    it('steps the start by 15 minutes without moving the end', async () => {
        const { user } = renderForm({
            mode: 'create',
            values: { date: '2026-12-22', start: '12:00', end: '13:00', title: '' },
        })

        await user.click(screen.getByRole('button', { name: 'Начало: на 15 минут позже' }))

        expect(screen.getByLabelText('Начало')).toHaveValue('12:15')
        expect(screen.getByLabelText('Окончание')).toHaveValue('13:00')

        await user.click(screen.getByRole('button', { name: 'Окончание: на 15 минут раньше' }))

        expect(screen.getByLabelText('Окончание')).toHaveValue('12:45')
    })

    it('shows the minimum duration error instead of moving the end', async () => {
        const { user } = renderForm({
            mode: 'create',
            values: { date: '2026-12-22', start: '12:00', end: '12:30', title: '' },
        })

        await user.click(screen.getByRole('button', { name: 'Начало: на 15 минут позже' }))

        expect(screen.getByLabelText('Окончание')).toHaveValue('12:30')
        expect(await screen.findByText('Бронь не может быть короче 30 минут')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled()
    })

    it('refuses to save a booking that has already finished', async () => {
        renderForm({ mode: 'edit', values: { ...FINISHED, title: '' }, original: FINISHED })

        expect(await screen.findByText('Завершённую бронь нельзя изменить')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Сохранить' })).toBeDisabled()
    })

    it('closes when the booking to delete is already gone', async () => {
        const deleted: Booking = { id: 'gone', date: '2026-12-23', start: '09:00', end: '10:00' }
        const { user, onClose } = renderForm({
            mode: 'edit',
            values: { ...deleted, title: '' },
            original: deleted,
        })

        await user.click(screen.getByRole('button', { name: 'Удалить' }))
        await user.click(screen.getAllByRole('button', { name: 'Удалить' }).at(-1)!)

        await vi.waitFor(() => expect(onClose).toHaveBeenCalled())
    })

    it('explains why a finished booking cannot be deleted, without save actions', async () => {
        const { user, onClose } = renderForm({ mode: 'edit', values: { ...FINISHED, title: '' }, original: FINISHED })

        await user.click(screen.getByRole('button', { name: 'Удалить' }))
        await user.click(screen.getAllByRole('button', { name: 'Удалить' }).at(-1)!)
        const alert = await screen.findByRole('alert')

        expect(alert).toHaveTextContent('Завершённую бронь нельзя удалить.')
        expect(within(alert).queryByRole('button')).not.toBeInTheDocument()
        expect(onClose).not.toHaveBeenCalled()
    })
})
