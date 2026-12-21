import { Spin } from 'antd'

export function PageSpinner() {
    return (
        <div className="d-flex flex-grow-1 align-items-center justify-content-center">
            <Spin size="large" aria-label="Загрузка" />
        </div>
    )
}
