import { Providers } from '@/app/Providers'
import { AntdRegistry } from '@ant-design/nextjs-registry'
import 'bootstrap/dist/css/bootstrap-utilities.min.css'
import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
    title: 'Бронирование переговорной',
    description: 'Бронирование переговорной комнаты на рабочий день',
}

export const viewport: Viewport = {
    width: 'device-width',
    initialScale: 1,
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
    return (
        <html lang="ru">
            <body>
                <AntdRegistry>
                    <Providers>{children}</Providers>
                </AntdRegistry>
            </body>
        </html>
    )
}
