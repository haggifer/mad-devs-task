import { create } from 'zustand'

interface DemoStore {
    isConflictForced: boolean
    setIsConflictForced: (value: boolean) => void
}

export const useDemoStore = create<DemoStore>()((set) => ({
    isConflictForced: false,
    setIsConflictForced: (value) => set({ isConflictForced: value }),
}))
