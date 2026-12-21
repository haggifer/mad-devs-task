import { createStyles } from 'antd-style'

const MOBILE_INPUT_HEIGHT = 48

export const useStyles = createStyles(({ token, css }) => {
    const narrow = `@media (max-width: ${token.screenSM}px)`

    return {
        form: css`
            ${narrow} {
                .ant-form-item {
                    margin-bottom: ${token.marginSM}px;
                }

                .ant-input-affix-wrapper,
                .ant-picker {
                    height: ${MOBILE_INPUT_HEIGHT}px;
                }
            }
        `,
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
            .ant-picker-input {
                align-self: stretch;
            }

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

            ${narrow} {
                width: 2.25rem;
                font-size: 12px;
            }
        `,
    }
})
