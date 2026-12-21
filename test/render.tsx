import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, renderHook, type RenderOptions } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App, ConfigProvider } from 'antd'
import ruRU from 'antd/locale/ru_RU'
import type { ReactElement, ReactNode } from 'react'

export const createTestQueryClient = () =>
    new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })

const createWrapper = (queryClient: QueryClient) =>
    function TestProviders({ children }: { children: ReactNode }) {
        return (
            <QueryClientProvider client={queryClient}>
                <ConfigProvider locale={ruRU} theme={{ token: { motion: false } }}>
                    <App>{children}</App>
                </ConfigProvider>
            </QueryClientProvider>
        )
    }

export const renderWithProviders = (ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) => {
    const queryClient = createTestQueryClient()
    const user = userEvent.setup({ pointerEventsCheck: 0 })

    return { user, queryClient, ...render(ui, { wrapper: createWrapper(queryClient), ...options }) }
}

export const renderHookWithProviders = <Result,>(hook: () => Result) => {
    const queryClient = createTestQueryClient()

    return { queryClient, ...renderHook(hook, { wrapper: createWrapper(queryClient) }) }
}
