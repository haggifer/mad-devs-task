'use client'

import { toApiError } from '@/client/api/api-error'
import { PageSpinner } from '@/client/components/PageSpinner'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App, ConfigProvider } from 'antd'
import ruRU from 'antd/locale/ru_RU'
import dayjs from 'dayjs'
import 'dayjs/locale/ru'
import dynamic from 'next/dynamic'
import { useState, type ReactNode } from 'react'

interface IProps {
    children: ReactNode
}

const MAX_RETRIES = 2

// The mock API lives in a service worker, so everything below it renders in the browser only.
const MockApiGate = dynamic(() => import('@/app/MockApiGate').then((module) => module.MockApiGate), {
    ssr: false,
    loading: () => <PageSpinner />,
})

dayjs.locale('ru')

const createQueryClient = () =>
    new QueryClient({
        defaultOptions: {
            queries: {
                retry: (failureCount, error) => failureCount < MAX_RETRIES && toApiError(error).isTransient,
            },
            mutations: { retry: false },
        },
    })

export function Providers({ children }: IProps) {
    const [queryClient] = useState(createQueryClient)

    return (
        <QueryClientProvider client={queryClient}>
            <ConfigProvider locale={ruRU}>
                <App className="d-flex flex-column flex-grow-1" notification={{ placement: 'bottomRight' }}>
                    <MockApiGate>{children}</MockApiGate>
                </App>
            </ConfigProvider>
        </QueryClientProvider>
    )
}
