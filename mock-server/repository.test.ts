import { createBookingRepository } from '@/mock-server/repository'
import type { Booking } from '@/shared/types'
import { describe, expect, it, vi } from 'vitest'

const SEED: Booking[] = [
    { id: 'b', date: '2026-12-22', start: '12:00', end: '13:00' },
    { id: 'a', date: '2026-12-22', start: '09:00', end: '10:00', title: 'Sync' },
    { id: 'c', date: '2026-12-29', start: '09:00', end: '10:00' },
]

const createRepository = (createSeed = () => SEED) => {
    let nextId = 0

    return createBookingRepository({ storage: localStorage, createSeed, createId: () => `new-${++nextId}` })
}

describe('createBookingRepository', () => {
    it('seeds the storage once and keeps it on later loads', () => {
        const createSeed = vi.fn(() => SEED)

        createRepository(createSeed).list({ from: '2026-12-01', to: '2026-12-31' })
        createRepository(createSeed).list({ from: '2026-12-01', to: '2026-12-31' })

        expect(createSeed).toHaveBeenCalledTimes(1)
    })

    it('lists a date range sorted by date and start', () => {
        const repository = createRepository()

        expect(repository.list({ from: '2026-12-22', to: '2026-12-28' }).map((b) => b.id)).toEqual(['a', 'b'])
    })

    it('creates, updates and removes bookings in the storage', () => {
        const repository = createRepository()

        const created = repository.create({ date: '2026-12-23', start: '10:00', end: '11:00' })
        repository.update('a', { date: '2026-12-22', start: '09:30', end: '10:30' })
        repository.remove('b')

        const reloaded = createRepository()

        expect(created).toEqual({ id: 'new-1', date: '2026-12-23', start: '10:00', end: '11:00' })
        expect(reloaded.get('new-1')).toEqual(created)
        expect(reloaded.get('a')).toEqual({ id: 'a', date: '2026-12-22', start: '09:30', end: '10:30' })
        expect(reloaded.get('b')).toBeUndefined()
    })

    it.each([
        ['unreadable JSON', '{broken'],
        ['not a list', '{}'],
        ['an empty row', '[null]'],
        ['a row without a start', '[{"id":"x","date":"2026-12-22","end":"10:00"}]'],
        ['a row with an impossible date', '[{"id":"x","date":"2026-02-30","start":"09:00","end":"10:00"}]'],
    ])('reseeds when the stored data is %s', (_, stored) => {
        localStorage.setItem('mad-devs-task:bookings', stored)

        expect(createRepository().get('a')).toEqual(SEED[1])
    })
})
