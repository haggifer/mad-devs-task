import { WORKDAY_END_MINUTES } from '@/shared/constants'
import { toTime } from '@/shared/time'
import { createStyles } from 'antd-style'

const GRID_PADDING = '0.75rem'
const WORKDAY_END = toTime(WORKDAY_END_MINUTES)

export const useStyles = createStyles(({ token, css }) => ({
    container: css`
        position: relative;
        flex: 1 1 0;
        min-height: 0;
        container-type: size;

        .ec {
            --ec-bg-color: ${token.colorBgContainer};
            --ec-text-color: ${token.colorText};
            --ec-border-color: ${token.colorBorderSecondary};
            --ec-today-bg-color: ${token.colorPrimaryBg};
            --ec-event-bg-color: ${token.colorPrimary};
            --ec-event-text-color: ${token.colorTextLightSolid};
            --ec-now-indicator-color: ${token.colorError};
            --ec-bg-event-opacity: 1;
            font-family: ${token.fontFamily};
            font-size: ${token.fontSizeSM}px;
        }

        .ec-toolbar {
            display: none;
        }

        .ec-body {
            padding-block: ${GRID_PADDING};
        }

        .ec-body .ec-sidebar {
            position: sticky;
            overflow: visible;

            .ec-slot.ec-hidden {
                visibility: visible;
            }

            &::after {
                content: '${WORKDAY_END}';
                position: absolute;
                inset-block-end: 0;
                inset-inline-end: 0;
                padding-inline-end: inherit;
                transform: translateY(50%);
                white-space: nowrap;
            }
        }

        .ec-mon {
            border-inline-start: 2px solid ${token.colorTextQuaternary};
        }

        .ec-bg-event.is-unavailable {
            background: repeating-linear-gradient(
                -45deg,
                ${token.colorFillTertiary} 0 6px,
                ${token.colorFillQuaternary} 6px 12px
            );
            cursor: not-allowed;
        }

        .ec-bg-event.is-loading {
            background: ${token.colorFillSecondary};
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .ec-event.is-booking {
            border-radius: ${token.borderRadiusSM}px;
            cursor: pointer;
        }

        .ec-event.is-finished {
            --ec-event-bg-color: ${token.colorTextQuaternary};
        }

        .ec-event.is-saving {
            opacity: 0.7;
        }

        .ec-event:focus-visible {
            outline: 2px solid ${token.colorPrimaryBorderHover};
            outline-offset: 1px;
        }
    `,
    eventBody: css`
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 0;
        overflow: hidden;
        line-height: 1.2;
    `,
    eventTime: css`
        font-size: 11px;
    `,
    eventTitle: css`
        font-size: ${token.fontSize}px;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    `,
    hoverLine: css`
        position: absolute;
        z-index: 2;
        height: 2px;
        margin-top: -1px;
        border-radius: 1px;
        background: ${token.colorTextQuaternary};
        pointer-events: none;
    `,
    untitled: css`
        font-weight: 400;
        font-style: italic;
        opacity: 0.85;
    `,
}))
