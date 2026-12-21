import { ConflictSwitch } from '@/client/components/ConflictSwitch'
import { useDemoStore } from '@/client/contexts/stores/demoStore'
import { renderWithProviders } from '@/test/render'
import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

afterEach(() => useDemoStore.setState({ isConflictForced: false }))

describe('ConflictSwitch', () => {
    it('is named by its label and toggles when the label is clicked', async () => {
        const { user } = renderWithProviders(<ConflictSwitch />)
        const toggle = screen.getByRole('switch', { name: 'Имитировать конфликт' })

        await user.click(screen.getByText('Имитировать конфликт'))

        expect(toggle).toBeChecked()
        expect(useDemoStore.getState().isConflictForced).toBe(true)
    })
})
