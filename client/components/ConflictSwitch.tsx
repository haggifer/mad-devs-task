import { useDemoStore } from '@/client/contexts/stores/demoStore'
import { Switch } from 'antd'
import { useId } from 'react'

export function ConflictSwitch() {
    const isConflictForced = useDemoStore((state) => state.isConflictForced)
    const setIsConflictForced = useDemoStore((state) => state.setIsConflictForced)
    const switchId = useId()

    return (
        <span className="d-inline-flex align-items-center gap-2">
            <Switch id={switchId} size="small" checked={isConflictForced} onChange={setIsConflictForced} />
            <label htmlFor={switchId} style={{ cursor: 'pointer' }}>
                Имитировать конфликт
            </label>
        </span>
    )
}
