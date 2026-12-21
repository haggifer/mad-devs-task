import { createStyles } from 'antd-style'

export const useStyles = createStyles(({ token, css }) => ({
    monthButton: css`
        width: 7.5rem;

        @media (max-width: ${token.screenSMMax}px) {
            width: 5rem;
            padding-inline: ${token.paddingXS}px;
        }
    `,
    datePicker: css`
        width: 8.5rem;
    `,
}))
