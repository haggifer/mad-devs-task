import { createStyles } from 'antd-style'

export const useStyles = createStyles(({ token, css }) => ({
    container: css`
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
        font-size: ${token.fontSizeSM}px;
    `,
    eventTitle: css`
        font-size: ${token.fontSize}px;
        font-weight: 600;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    `,
    untitled: css`
        font-weight: 400;
        font-style: italic;
        opacity: 0.85;
    `,
}))
