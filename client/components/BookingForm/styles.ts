import { createStyles } from 'antd-style'

export const useStyles = createStyles(({ token, css }) => ({
    timePopup: css`
        && .ant-picker-content {
            height: auto;
        }

        && .ant-picker-time-panel-column {
            overflow: hidden;

            &::after {
                display: none;
            }
        }
    `,
    timeField: css`
        flex: 1 1 0;
        min-width: 0;
    `,
    timeInput: css`
        .ant-picker-suffix {
            align-self: stretch;
            margin-block: -${token.paddingXXS}px;
            margin-inline-end: -${token.paddingSM - token.lineWidth}px;
        }
    `,
    stepper: css`
        display: flex;
        flex-direction: column;
        height: 100%;
        overflow: hidden;
        border-inline-start: ${token.lineWidth}px solid ${token.colorBorder};
        border-start-end-radius: ${token.borderRadius - token.lineWidth}px;
        border-end-end-radius: ${token.borderRadius - token.lineWidth}px;
        pointer-events: auto;
    `,
    stepButton: css`
        display: flex;
        flex: 1;
        align-items: center;
        justify-content: center;
        width: 1.5rem;
        padding: 0;
        border: none;
        background: transparent;
        color: ${token.colorTextTertiary};
        font-size: 9px;
        cursor: pointer;

        & + & {
            border-block-start: ${token.lineWidth}px solid ${token.colorBorder};
        }

        &:hover:not(:disabled) {
            color: ${token.colorPrimary};
            background: ${token.colorFillTertiary};
        }

        &:focus-visible {
            outline: 2px solid ${token.colorPrimaryBorder};
        }

        &:disabled {
            color: ${token.colorTextQuaternary};
            cursor: not-allowed;
        }
    `,
}))
