import { toApiError } from '@/client/api/api-error'
import { useDemoStore } from '@/client/contexts/stores/demoStore'
import { FORCE_CONFLICT_HEADER } from '@/shared/constants'
import axios from 'axios'

const TIMEOUT_MS = 15_000

let requestsReady: Promise<unknown> = Promise.resolve()

export const http = axios.create({ baseURL: '/api', timeout: TIMEOUT_MS })

export const holdRequestsUntil = (ready: Promise<unknown>) => {
    requestsReady = ready
}

http.interceptors.request.use(async (config) => {
    await requestsReady

    if (useDemoStore.getState().isConflictForced && config.method !== 'get' && config.method !== 'delete') {
        config.headers.set(FORCE_CONFLICT_HEADER, '1')
    }

    return config
})

http.interceptors.response.use(undefined, (error: unknown) => Promise.reject(toApiError(error)))
