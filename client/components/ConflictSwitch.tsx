import { useDemoStore } from '@/client/contexts/stores/demoStore'
import { Switch } from 'antd'
import { useId } from 'react'

export function ConflictSwitch() {
    const isConflictForced = useDemoStore((state) => state.isConflictForced)
    const setIsConflictForced = useDemoStore((state) => state.setIsConflictForced)
    const labelId = useId()

    return (
        <span className="d-inline-flex align-items-center gap-2">
            <Switch size="small" checked={isConflictForced} onChange={setIsConflictForced} aria-labelledby={labelId} />
            <span id={labelId}>Имитировать конфликт на сервере</span>
        </span>
    )
}
