'use client'

import { PageSpinner } from '@/client/components/PageSpinner'
import { startMockApi } from '@/mock-server/browser'
import { Result } from 'antd'
import { useEffect, useState, type ReactNode } from 'react'

interface IProps {
    children: ReactNode
}

type GateState = 'starting' | 'ready' | 'failed'

export function MockApiGate({ children }: IProps) {
    const [state, setState] = useState<GateState>('starting')

    useEffect(() => {
        startMockApi()
            .then(() => setState('ready'))
            .catch((error: unknown) => {
                console.error(error)
                setState('failed')
            })
    }, [])

    if (state === 'failed') {
        return (
            <Result
                status="error"
                title="Не удалось запустить демо-сервер"
                subTitle="Обновите страницу. Если ошибка повторится, откройте приложение в другом браузере."
            />
        )
    }

    if (state === 'starting') {
        return <PageSpinner />
    }

    return children
}
