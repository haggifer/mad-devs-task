import { createStyles } from 'antd-style'

const FLOATING_BUTTON_SIZE = 48

export const useStyles = createStyles(({ token, css }) => {
    const narrow = `@media (max-width: ${token.screenSM}px)`
    const belowDesktop = `@media (max-width: ${token.screenLG}px)`

    const floatingButtonOffset = token.marginSM

    return {
        page: css`
            min-height: 0;
            padding: ${token.paddingXS}px;

            ${belowDesktop} {
                padding-block-end: ${FLOATING_BUTTON_SIZE + floatingButtonOffset + token.marginXS}px;
            }
        `,
        dateNav: css`
            display: flex;
            align-items: center;
            gap: ${token.marginXXS}px;

            ${narrow} {
                width: 100%;
            }
        `,
        monthButton: css`
            width: 7.5rem;

            @media (max-width: ${token.screenSMMax}px) {
                width: 5rem;
                padding-inline: ${token.paddingXS}px;
            }

            ${narrow} {
                flex: 1 1 0;
                width: auto;
                min-width: 0;
            }
        `,
        datePicker: css`
            width: 8.5rem;
        `,
        actions: css`
            display: flex;
            align-items: center;
            gap: ${token.marginXS}px;
            margin-inline-start: auto;

            ${narrow} {
                display: contents;
            }
        `,
        conflictSwitch: css`
            ${narrow} {
                display: none;
            }
        `,
        createButton: css`
            ${belowDesktop} {
                &.ant-btn {
                    position: fixed;
                    inset-block-end: ${floatingButtonOffset}px;
                    inset-inline-end: ${token.marginLG}px;
                    z-index: 20;
                    width: ${FLOATING_BUTTON_SIZE}px;
                    height: ${FLOATING_BUTTON_SIZE}px;
                    padding: 0;
                    border-radius: 50%;
                    box-shadow: ${token.boxShadow};
                    font-size: 1.25rem;
                }
            }
        `,
        createLabel: css`
            ${belowDesktop} {
                display: none;
            }
        `,
    }
})
