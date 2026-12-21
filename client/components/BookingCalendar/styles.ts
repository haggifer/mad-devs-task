import { BOOKING_TEXT } from '@/client/components/BookingCalendar/calendar-events'
import { WORKDAY_END_MINUTES } from '@/shared/constants'
import { toTime } from '@/shared/time'
import { createStyles } from 'antd-style'

const BOTTOM_LABEL_SPACE = '0.5rem'
const CALENDAR_MAX_HEIGHT = '840px'
const SCROLLBAR_SIZE = 12
const WORKDAY_END = toTime(WORKDAY_END_MINUTES)

export const useStyles = createStyles(({ token, css }) => ({
    container: css`
        position: relative;
        flex: 1 1 0;
        min-height: 0;
        max-height: ${CALENDAR_MAX_HEIGHT};
        container-type: size;

        .ec {
            --ec-bg-color: ${token.colorBgContainer};
            --ec-text-color: ${token.colorText};
            --ec-border-color: ${token.colorBorderSecondary};
            --ec-today-bg-color: ${token.colorPrimaryBg};
            --ec-event-bg-color: ${token.colorPrimary};
            --ec-event-text-color: ${token.colorTextLightSolid};
            --ec-bg-event-opacity: 1;
            font-family: ${token.fontFamily};
            font-size: ${token.fontSizeSM}px;
        }

        .ec-toolbar {
            display: none;
        }

        /* The hour column is sticky inside the scrolling area, so only a styled track can start where the days do.
           Browsers without ::-webkit-scrollbar (Firefox) keep their native full-width scrollbar. */
        .ec-main::-webkit-scrollbar {
            width: ${SCROLLBAR_SIZE}px;
            height: ${SCROLLBAR_SIZE}px;
            background: transparent;
        }

        .ec-main::-webkit-scrollbar-track:horizontal {
            margin-inline-start: var(--ec-sidebar-width);
            background: ${token.colorFillQuaternary};
        }

        .ec-main::-webkit-scrollbar-thumb {
            border: 3px solid transparent;
            border-radius: ${SCROLLBAR_SIZE}px;
            background: ${token.colorTextQuaternary};
            background-clip: padding-box;
        }

        .ec-main::-webkit-scrollbar-thumb:hover {
            background-color: ${token.colorTextTertiary};
        }

        .ec-body {
            padding-block-end: ${BOTTOM_LABEL_SPACE};
        }

        .ec-header .ec-sidebar {
            border-block-end-color: transparent;
        }

        .ec-body .ec-sidebar {
            position: sticky;
            z-index: 3;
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
                line-height: 1;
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

        .ec-bg-event.is-slots {
            background: transparent;
            pointer-events: auto;
        }

        .ec-bg-event.is-now {
            z-index: 1;
            background: transparent;
            pointer-events: none;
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
        gap: ${BOOKING_TEXT.gap}px;
        min-width: 0;
        overflow: hidden;
        line-height: ${BOOKING_TEXT.lineHeight};
    `,
    inlineEventBody: css`
        flex-direction: row;
        align-items: baseline;
        gap: ${token.marginXXS}px;

        && > .ant-typography {
            flex: 1 1 0;
            min-width: 0;
        }
    `,
    eventTime: css`
        flex-shrink: 0;
        font-size: ${BOOKING_TEXT.timeSize}px;
        white-space: nowrap;
    `,
    eventTitle: css`
        &.ant-typography {
            flex-shrink: 0;
            margin: 0;
            color: inherit;
            font-size: ${BOOKING_TEXT.titleSize}px;
            font-weight: 500;
            line-height: ${BOOKING_TEXT.lineHeight};
            overflow-wrap: anywhere;
            hyphens: auto;
        }

        /* antd decides a title is cut by appending an empty <em> and checking that its box stays inside the title.
           With a line height below the font's own height that box sticks out of every title, even one that fits. */
        &.ant-typography > em:empty {
            font-size: 0;
        }
    `,
    nowLine: css`
        position: absolute;
        inset-inline: 0;
        height: 2px;
        background: ${token.colorError};

        &::before {
            position: absolute;
            inset-block-start: 50%;
            inset-inline-start: -5px;
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: inherit;
            content: '';
            translate: 0 -50%;
        }
    `,
    overlay: css`
        position: absolute;
        inset: 0;
        z-index: 10;
        display: flex;
        align-items: center;
        justify-content: center;
        background: color-mix(in srgb, ${token.colorBgLayout} 60%, transparent);
        cursor: progress;
    `,
    slots: css`
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
    `,
    slot: css`
        position: relative;
        flex: 1;
        cursor: pointer;

        @media (hover: hover) {
            &:hover::before {
                content: '';
                position: absolute;
                inset-inline: 0;
                top: 0;
                height: 1px;
                background-color: ${token.colorBorder};
            }
        }
    `,
    untitled: css`
        &&.ant-typography {
            font-weight: 400;
        }

        font-style: italic;
        opacity: 0.85;
    `,
}))
