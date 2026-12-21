import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

const createMediaQueryList = (query: string): MediaQueryList => ({
    matches: query.includes('hover: hover'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
})

class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
}

window.matchMedia = createMediaQueryList
window.ResizeObserver = ResizeObserverStub

afterEach(() => {
    cleanup()
    localStorage.clear()
})
