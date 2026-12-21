'use client'

import { holdRequestsUntil } from '@/client/api/http'
import { Result } from 'antd'
import { useEffect, useState, type ReactNode } from 'react'

interface IProps {
    children: ReactNode
}

// The page sends its first requests from its own effects, which run before this component's effects, so the worker is
// started and requests are held as soon as this browser-only module loads.
const mockApiStarted = import('@/mock-server/browser').then((module) => module.startMockApi())

holdRequestsUntil(mockApiStarted)

export function MockApiGate({ children }: IProps) {
    const [isFailed, setIsFailed] = useState(false)

    useEffect(() => {
        mockApiStarted.catch((error: unknown) => {
            console.error(error)
            setIsFailed(true)
        })
    }, [])

    if (isFailed) {
        return (
            <Result
                status="error"
                title="Не удалось запустить демо-сервер"
                subTitle="Обновите страницу. Если ошибка повторится, откройте приложение в другом браузере."
            />
        )
    }

    return children
}
