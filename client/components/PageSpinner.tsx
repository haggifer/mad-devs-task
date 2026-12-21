import { Spin } from 'antd'

export function PageSpinner() {
    return (
        <div className="d-flex flex-grow-1 align-items-center justify-content-center">
            <Spin aria-label="Загрузка" />
        </div>
    )
}
