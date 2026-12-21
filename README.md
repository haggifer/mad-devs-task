# Meeting room booking

A booking interface for one meeting room within a working day (09:00–18:00): pick a date, see its bookings, create,
edit, move and delete them.

**Demo:** https://mad-devs-task.vercel.app

## How to run

Requirements: Node.js 22.12 or later, with npm.

```bash
npm install
npm run dev          # http://localhost:3000
npm test             # unit and integration tests (Vitest)
npm run typecheck
npm run lint
npm run build        # production build
```

The mock API runs in the browser as a service worker, so the app needs a browser that allows service workers on the
page's origin (any current desktop or mobile browser on `localhost` or HTTPS). On the first visit the app fills the
browser's `localStorage` with sample bookings; clear the site's data to start over.

## Status

**Time spent:** about 5 hours.

### Done

- **Booking:** picking a date, a month grid of the bookings, and creating, editing, moving (by drag) and deleting
  bookings.
- **Business rules:** all eight, checked in the form as values change and again by the mock API, which maps its
  violations back onto the form fields.
- **UI states:**
    - Loading: one veil with a spinner over the calendar.
    - Empty: a month without bookings shows its free days, ready to click; there is no separate message.
    - Errors: a failed load with a retry button, a failed refresh that keeps the last data, and validation, conflict
      and «already deleted» messages in the form.
    - Form submission: Save and Delete show progress, and the form can't be closed mid-save. A dropped booking locks
      the grid until its save finishes.
- **Server conflicts (rule 8):** a clear message, a reload of the bookings and every entered value kept, plus a
  suggested free start, on a later day if needed. A demo switch forces conflicts.
- **Architecture:** the API layer is separate from the UI. The mock API (MSW) can be replaced by a real API without
  touching the UI.
- **Responsive layout and accessibility:** checked on six target viewports. Labelled controls, a keyboard path
  through «Новая бронь» and the form, and booking times kept for screen readers.
- **Tests:** 155 unit and integration tests (Vitest, React Testing Library, MSW).

### Not done, and what comes next by priority

1. **End-to-end tests** (Playwright with axe) for what jsdom can't check: dragging, the no-scroll layout, the
   lock during a save and accessibility in a real browser.
2. **Testing on real touch devices:** long press to pick up a booking and scrolling near the edges were only tried
   with desktop emulation.
3. **A button to reset the sample data.** Today a reviewer has to clear the site's data.
4. **Keyboard dragging.** Not planned: the form covers every task a drag does.

## Tech stack

| Concern         | Choice                                                                 | Notes                                                                                                                                                                                                                                                                               |
| --------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Language        | TypeScript (strict)                                                    |                                                                                                                                                                                                                                                                                     |
| Framework       | Next.js 16 (App Router), React 19                                      | One page. The booking UI renders in the browser only, because the mock API, the stored data and the current time all live there.                                                                                                                                                    |
| UI components   | Ant Design 6                                                           | `ru_RU` locale, `@ant-design/nextjs-registry`. Forms, date and time pickers, modal, notifications, switch, spinner.                                                                                                                                                                 |
| Styling         | antd-style, Bootstrap utility classes (`bootstrap-utilities.css` only) | Utility classes for simple layout, `createStyles` with antd tokens for the rest. All colours come from antd's theme tokens.                                                                                                                                                         |
| Calendar grid   | EventCalendar (`@event-calendar/react`, MIT)                           | Its `columnWidth` gives fixed-width day columns that scroll sideways, and it handles clicks, dragging with 15-minute snapping, and drop checks. FullCalendar (`dayMinWidth`) and DayPilot (fixed column width) charge for fixed-width columns. See [Calendar grid](#calendar-grid). |
| Dates in the UI | Day.js                                                                 | Required by antd's pickers. The booking rules work on `YYYY-MM-DD` and `HH:mm` strings and minutes since midnight, so they need no date library.                                                                                                                                    |
| HTTP client     | Axios                                                                  | One instance with one error normaliser: conflict, not found, validation, network, unknown.                                                                                                                                                                                          |
| Server state    | TanStack Query                                                         | Queries by date range: the month on screen (its neighbours prefetched), the month of the form's date and the 14 days «Новая бронь» searches. See [Loading and staying in sync](#loading-and-staying-in-sync).                                                                       |
| Client state    | Zustand                                                                | The forced-conflict demo switch. The chosen date lives in the URL (`?date=YYYY-MM-DD`).                                                                                                                                                                                             |
| Forms           | react-hook-form + Zod (`@hookform/resolvers`)                          | The form and the mock API use the same schema and rule functions.                                                                                                                                                                                                                   |
| Mock API        | MSW 3 (browser worker), data in `localStorage`                         | The page renders at once; API requests wait until the worker has started. The worker also runs in a deployed demo, which has no other back end. A real API would replace it without changes to the UI.                                                                              |
| Tests           | Vitest + React Testing Library + user-event, jsdom                     | MSW's Node server answers with the same handlers as the browser worker.                                                                                                                                                                                                             |
| Tooling         | npm, ESLint, Prettier                                                  |                                                                                                                                                                                                                                                                                     |

Development was test-driven for the booking rules, the date helpers, the sample data, the mock API and the API layer:
each got failing tests first. The form, the calendar's event mapping and the new-booking defaults have tests as well.
jsdom does no layout, so the drag gesture and the sizes were checked in a real browser instead (see
[Target viewports](#target-viewports)).

## Project structure

```text
app/            Next.js routes: root layout, page, providers, the gate that starts the mock API
client/         everything that runs as the UI
  api/          Axios instance, error normaliser, booking resource functions, query keys
  components/   calendar, booking form, page with toolbar, demo switch, spinner
  hooks/        query and mutation hooks, current time, calendar row height
  contexts/stores/  Zustand store for the demo switch
mock-server/    MSW handlers, localStorage repository, sample data, browser worker setup
shared/         booking types, API error types, Zod schemas, pure booking rules, date and time helpers, constants
test/           test helpers: mock API on MSW's Node server, render with providers
public/         mockServiceWorker.js
```

- **Imports go one way.** `client` and `mock-server` both import from `shared`. Neither imports from the other; only
  `app/MockApiGate.tsx` starts the worker. The page renders at once; the API layer holds its requests until the worker
  is ready, so the calendar's loading veil covers the start-up. An ESLint rule enforces this.
- **The booking rules are pure functions** in `shared` that take the current time as an argument, so tests pin time
  without fake timers.
- **The demo switch reaches the mock API as a request header** (`X-Mock-Force-Conflict`) that the API layer adds while
  the switch is on. A real API would ignore it.

## Calendar grid

### Layout

- **One month at a time, scrolled freely sideways.** The grid shows the whole weeks that cover one calendar month:
  from the Monday on or before the 1st to the Sunday on or after the last day, 5 or 6 weeks. Each day is a column of
  fixed width, and the row of days scrolls without snapping. The hour labels stay pinned on the left, so the time
  stays readable after scrolling. Buttons labelled with the previous and next month's names (shortened on narrow
  screens) move to that month; between them sit the date picker and a target button that goes to today.
- **Opening a date.** On load the grid opens the current month and scrolls to today. Picking a date opens its month
  and scrolls to that day; the target button («Сегодня») does the same for today. The chosen date is kept in the URL
  (`?date=`).
- **Weeks are marked.** Each Monday column has a stronger left border. Day headers show the weekday, the date and the
  month; the date picker in the toolbar shows the chosen date.
- **Weekends and the past are shown as unavailable.** Saturdays, Sundays, past days and the part of today before the
  current time share one hatched background and take no clicks. Past bookings stay visible in grey and read-only.
- **While the month's bookings load**, a light grey veil with one spinner covers the calendar, the same one that
  covers it while a dropped booking saves.
- **A line marks the current time** in today's column, above the bookings, and moves every minute. Before 09:00 it
  sits on the grid's top edge and after 18:00 on its bottom edge, so today's position stays visible all day.
- **Grid lines** are drawn every 30 minutes; times snap to 15 minutes. The hour column labels every hour from 09:00
  to 18:00. The 09:00 label sits across the grid's top edge, reaching into the borderless top-left header cell;
  a little space below the last row holds the 18:00 label.
- **Bookings** show the time range in 11px above the title in 14px. A booking too short for the time and one title
  line stacked (30 minutes at small row heights, 45 minutes at the smallest) shows only the title; the time stays
  readable to screen readers. A title wraps onto as many lines as the booking's height allows, with
  Russian hyphenation; only when it still doesn't fit is it cut with an ellipsis, and hovering it then shows the full
  title in a tooltip below. Touch screens show no tooltips, since a tap would open one and leave it open. Untitled
  bookings show «Без названия» in a lighter italic.

### Sizes

Sizes come from the font size and the layout, not from the screen. A cell never shrinks below its minimum.

|                  | Minimum                                                      | Maximum | Between the two                                                      |
| ---------------- | ------------------------------------------------------------ | ------- | -------------------------------------------------------------------- |
| Calendar height  | Nine minimum hour rows                                       | 840px   | The free height of the page; on a Full HD screen it reaches 840px    |
| Hour row height  | 2.75rem: a 30-minute booking still fits one line of text     | None    | The calendar's height, less its header, divided by nine              |
| Day column width | 140px: room for the time range and a short title on one line | 12rem   | The free width divided by seven, so a whole week shows where it fits |

- **Column width** is a CSS `clamp()` passed to EventCalendar's `columnWidth`.
- **Row height** is measured in JavaScript (`client/hooks/useSlotHeight.ts`), the one visual job not done in CSS:
  EventCalendar positions bookings in pixels from its numeric `slotHeight` option, so CSS cannot stretch its rows.
  A `ResizeObserver` on the grid's container recomputes it.
- **On screens 992px wide and narrower** «Новая бронь» becomes a round floating button in the bottom-right corner.
- **On screens 576px wide and narrower** the month buttons, the date picker and the today button share the full width,
  and the demo switch is left to the booking form. The form's inputs grow to 48px for touch, with larger time
  stepper arrows and less space between the fields.
- Where the screen is shorter than nine minimum rows (a phone held sideways), the minimum wins and the page scrolls
  vertically.

### Interactions

- **Hovering an empty slot** with a mouse shows a thin light grey line where a click would start the booking. It
  appears only on bookable time and disappears over bookings. It is pure CSS: every bookable day gets a background event
  holding a column of 15-minute slot elements, each drawing the line on `:hover`. The same slot elements take the
  click, so they also decide the new booking's start.
- **Click an empty slot** in an available day to open the create form. The start is the clicked 15-minute slot and the
  end is one hour later, cut at 18:00. The last slot starts at 17:30, the latest start that leaves 30 minutes.
- **The form** asks for the title first, then the date, start and end. Start and end use antd time pickers in
  15-minute steps, limited to the working day; their lists show every option at once and don't scroll when one is
  picked. Up and down arrows inside each picker move it by one 15-minute step. Start and end change independently:
  the form never adjusts one to fit the other. The form checks the rules as values change: a broken rule shows under
  its field at once and «Сохранить» stays disabled until it is fixed.
- **Click a booking** to open the edit form. A finished booking opens no form: a notification says it can't be
  changed.
- **Drag a booking** to move it, in 15-minute steps, to another time or another day; its duration stays the same. On a
  touch screen a booking is picked up by a long press, so a swipe still scrolls the grid. Dragging near the edge
  scrolls the grid. Finished bookings cannot be dragged. Bookings cannot be resized by dragging.
- **While dragging**, the booking only moves to spots that pass every rule the UI can check: not in the past, not on
  a weekend, inside working hours, no overlap with a visible booking. Over a spot that breaks one, the preview stays at
  the last allowed spot; releasing it there returns the booking to where it started, and no request is sent.
- **Dropping** saves the move. The booking stays at the new spot, and a light grey veil with a spinner covers the
  calendar until the save finishes, so nothing else can be changed meanwhile. If the save fails, the booking returns
  to its old spot and the edit form opens with the dropped date and times and the server's error, including the
  suggested start on a conflict.
- **Keyboard users** create and edit bookings through the «Новая бронь» button and the edit form; dragging is not
  needed for any task. Bookings in the grid are focusable buttons.

## Loading and staying in sync

- **The API takes a date range.** Besides the given `GET /api/bookings?date=YYYY-MM-DD`, the API answers
  `GET /api/bookings?from=YYYY-MM-DD&to=YYYY-MM-DD` (both inclusive), so a month's range loads in one request instead
  of 35–42.
- **Bookings load by displayed range.** Opening a month loads its whole range in one request; until it arrives, the
  calendar shows the loading veil. Nothing loads while scrolling within the month. The previous and next months
  are fetched ahead, so moving to them is usually instant.
- **Polling keeps the grid fresh.** Every 60 seconds the range on screen is fetched again. Polling pauses while the
  tab is hidden and catches up when the tab regains focus or the connection returns. A month opened again is fetched
  again if its data is older than 60 seconds.
- **Every change reloads the bookings at once**, whether it succeeded or failed, so a conflict also shows the latest
  state.
- **Errors.** A failed first load shows an error with a retry button above the grid. A failed refresh keeps the last
  loaded bookings and says so. Network errors and 5xx responses are retried twice; 4xx responses are not.
- **Why polling is enough.** The server checks every rule on every write, and rule 8 already makes a stale view safe:
  a booking based on old data gets a conflict, which the UI handles. Polling only shortens the time the grid looks
  out of date. One room gets few changes, and a minute of delay costs a user at most one conflict message. Pushed
  updates (server-sent events, WebSockets) would add a server channel and reconnect handling without making any
  booking more correct. They would be worth it with many people editing at once or a need for instant updates, which
  this app does not have.

## Target viewports

Every target shows all nine hour rows at once, without vertical scrolling, in portrait orientation. Checked in Chrome
with the page in frames of each viewport's size, less the browser's own toolbars:

| Device                     | Viewport (CSS px) | Page height used | Row height per hour            |
| -------------------------- | ----------------- | ---------------- | ------------------------------ |
| Full HD monitor            | 1920 × 1080       | 950 px           | 86 px (calendar at its 840 px) |
| Laptop                     | 1366 × 768        | 638 px           | 56 px                          |
| 10" tablet (iPad 10th gen) | 820 × 1180        | 1110 px          | 86 px (calendar at its 840 px) |
| 7" tablet                  | 600 × 960         | 890 px           | 78 px                          |
| Current iPhone (iPhone 17) | 402 × 874         | 734 px           | 60 px                          |
| iPhone SE                  | 375 × 667         | 552 px           | 44 px (minimum)                |

## Business rules and design decisions

### Rules from the assignment, as implemented

| #   | Rule                                                   | How it is applied                                                                                                |
| --- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| 1   | Start and end lie within the working day               | 09:00 is a valid start and 18:00 a valid end; both bounds are inclusive.                                         |
| 2   | `start < end`                                          | Enforced; it also follows from rule 3.                                                                           |
| 3   | Minimum duration 30 minutes                            | Exactly 30 minutes is valid.                                                                                     |
| 4   | Maximum duration 2 hours                               | Exactly 2 hours is valid.                                                                                        |
| 5   | Bookings must not overlap                              | Touching bounds are allowed: 10:00–11:00 and 11:00–12:00 can both exist.                                         |
| 6   | No booking in the past                                 | Today: the earliest start is the next time step after the current time. Past dates: nothing can be created.      |
| 7   | An edited booking does not conflict with itself        | The booking being edited is left out of the overlap check.                                                       |
| 8   | The server may return a conflict the UI did not expect | The UI shows a message, reloads the bookings and keeps everything the user entered. See [Conflicts](#conflicts). |

The mock API checks every rule again on each create and edit: broken rules get `422` with the list of violations, an
overlap gets `409`, a missing booking `404`, a malformed request `400`. The UI checks the same rules before
submitting and maps the API's violations back onto the form fields.

### Decisions on points the assignment leaves open

- **Time step.** Start and end are picked with a 15-minute step. _Asked the employer; this may change._
- **Bookable days.** Monday to Friday only. Weekends stay in the grid as unavailable days, like past ones, so the week
  keeps the shape users know from other calendars. Public holidays are not taken into account.
- **Booking horizon.** No limit on how far ahead a booking can be made.
- **Timezone.** The whole app works in one timezone: the local time of the user's device. Multi-timezone support is
  not in the requirements.
- **One room.** There is no room selection.
- **Back-to-back bookings.** Allowed even when together they exceed 2 hours (10:00–12:00 and 12:00–14:00). There is no
  limit on bookings per day.
- **Access.** No authentication and no roles: anyone can edit or delete any booking that is not finished. There is no
  organizer field.
- **Finished bookings.** A booking whose end has passed is read-only: it cannot be edited, moved or deleted. This
  covers all bookings on past dates.
- **Bookings in progress.** A booking that has started and not yet ended can be edited and deleted like any other
  booking. Rule 6 applies to its start only when the start is changed, so the user can extend it, end it early or
  rename it. The end must stay after the current time, and every other rule still applies.
- **Moving a booking.** Editing or dragging can change the date and the times. Every rule is checked again.
- **Title.** Optional, at most 100 characters. A title of spaces only is saved as empty. Bookings without a title are
  shown as «Без названия» in a lighter italic, so they stand apart from real titles.
- **Deleting.** The user confirms before a booking is deleted.
- **Interface.** Russian, 24-hour clock, weeks start on Monday.

### Conflicts

- **Message.** A conflict response does not reveal which booking caused it. It tells the user that the time is taken
  and suggests where a booking of the same duration would fit every rule: the earliest start on the same date at or
  after the requested start, otherwise the first free start on the following working days, up to 30 days ahead. The
  suggestion comes with its date (`suggestion: { date, start }`), and the message shows it, e.g. «Ближайшее свободное
  начало — ср, 23 декабря, 09:00». If nothing fits within 30 days, the message says so.
- **Why the conflicting booking is not named.** Today every booking is visible to everyone, so naming it would reveal
  nothing. The response is shaped for the app's future: once it has authentication and roles, other people's bookings
  may be private, and a failed request must not expose them.
- **Applying the suggestion.** The form offers a button that moves the booking to the suggested date and start and
  keeps the duration. Nothing else in the form changes.
- **After a conflict.** The bookings are reloaded and the form keeps every value the user entered.
- **Booking deleted while being edited.** If the booking was deleted in the meantime (for example, from another tab),
  the user is told so and offered to create a new booking from what they entered.
- **Edits by others.** Two people editing the same booking at once is not handled specially: there are no users, so
  the last save wins.

### Demo controls

- **Forced conflict.** A switch makes the server reject every create and edit as a conflict, so rule 8 can be checked
  in the demo. Deleting is not affected. The same switch is shown in the create and edit forms, so a reviewer can
  turn it off there and save the booking without losing what was entered. It is off when the app loads.
- **Suggested time under a forced conflict.** A forced conflict mocks the client and server being out of sync, for
  example when someone added a booking a moment ago. It exists only to exercise the UI. The server returns a random
  start on the same date (or, if none is free, the first one on the following working days) from which a booking of
  the same duration fits the real bookings and every rule, and the UI suggests it. Nothing extra is stored. While the
  switch is on, saving at the suggested time fails again.

### Data and sample bookings

- **Storage.** Bookings are stored in the browser's `localStorage` and survive reloads. A production app would keep
  them on a real server.
- **Sample data.** On the first load, when nothing is stored yet, the app generates sample bookings relative to the
  user's current date: every working day from one week before today to two weeks after it has 1 to 2 hours booked,
  in 1 to 4 bookings. Each week has one or two 2-hour bookings, and every week with at least three working days in
  that range has bookings of every allowed length: 30, 45, 60, 90 and 120 minutes. There are no 15-minute bookings,
  because rule 3 sets a 30-minute minimum. Every sample booking satisfies all the rules above.
- **Latency.** The mock API answers after 400 ms, so loading and saving states are visible.

## Open questions

- **Time step.** Asked the employer whether any minute can be chosen or a fixed step applies. Until they answer, the
  step is 15 minutes (`TIME_STEP_MINUTES` in `shared/constants.ts`).
