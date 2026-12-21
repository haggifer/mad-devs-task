# Manual test scenarios

Run the app (`pnpm dev`) in a current desktop browser; repeat the layout section in the device toolbar of the
browser's developer tools. "Today" means the current date and time of the device. To start from fresh sample data,
clear the site's data for the app's origin and reload.

## 1. First load and sample data

1. Open the app with no stored data. A spinner shows while the mock API starts, then the current month's grid opens
   scrolled to today.
2. Working days from a week ago to two weeks ahead have bookings, 1 to 2 hours a day; weekends have none.
3. Each full week has one or two 2-hour bookings and bookings of 30, 45, 60 and 90 minutes.
4. Reload: the same bookings come back (they are stored in `localStorage`).

## 2. Grid layout

1. Weekends, past days and the passed part of today are hatched grey; past bookings are grey.
2. Monday columns have a stronger left border; today's column has a light blue background and a red current-time line
   that moves every minute.
3. Hour labels run from 09:00 to 18:00. 09:00 sits across the grid's top edge in the borderless top-left cell; 18:00
   is fully visible under the last row.
4. Scroll the days sideways: the hour column stays pinned on the left.
5. While the month loads (throttle the network in developer tools), a light grey veil with a single spinner covers
   the calendar; the day columns show no spinners of their own.

## 3. Sizes and viewports

For each size, the nine hours are visible without vertical scrolling (portrait):
1920 × 1080, 1366 × 768, 820 × 1180, 600 × 960, 402 × 874, 375 × 667.

1. The calendar fills the window height up to 840px (reached on a Full HD screen); its rows stretch to fill it and
   never go below 2.75rem per hour.
2. Day columns stay between 6rem and 12rem wide; a whole week shows where it fits.
3. On phones the toolbar takes two rows: the arrow buttons show short month names, the conflict switch reads
   «Конфликт», and «Новая бронь» shows only its icon.
4. A phone held sideways scrolls vertically (the minimum row height wins).

## 4. Navigation

1. «‹ Ноябрь» / «Январь ›» (current neighbours) switch the month; the grid scrolls to the 1st, or to today in the
   current month. The URL gets `?date=`.
2. The toolbar reads «‹ Ноябрь», the date picker, a target button, «Январь ›», with no month title. The target button
   (tooltip and accessible name «Сегодня») returns to today's month and scrolls to today, also from within the current
   month after scrolling away from today.
3. Pick a date in the toolbar's date picker: its month opens scrolled to that date.
4. Reload with `?date=2027-01-15`: January 2027 opens at the 15th. `?date=abc` falls back to today; `?date=0050-01-15`
   opens January of year 50 without freezing the tab.

## 5. Booking display

1. Bookings show an 11px time above a 14px title, 30-minute ones included. When the window is so short that a
   booking can't fit both stacked, its time and title share one line, time first.
2. A long title wraps onto as many lines as fit, hyphenated in Russian; a title that still doesn't fit ends with an
   ellipsis, and hovering it shows the full title in a tooltip below. Titles that fit show no tooltip.
3. Untitled bookings show «Без названия» in a lighter italic.

## 6. Creating a booking

1. Hover an empty bookable slot with a mouse: a thin light grey line marks the 15-minute start. No line over weekends,
   the past or bookings.
2. Click the slot: the create form opens with that start and an end one hour later (cut at 18:00; a click at 17:45
   starts at 17:30).
3. «Новая бронь» opens the form at the first free hour from now.
4. The form's fields: «Название», «Дата», «Начало», «Окончание». Save a valid booking: the form closes, «Бронь
   создана» appears, the booking shows in the grid.
5. Leave the title empty or type only spaces: the booking is saved as «Без названия». The title stops at 100
   characters.

## 7. Form validation

Each case shows a message under the field at once, and «Сохранить» is disabled until it is fixed:

1. End 15 minutes after start: «Бронь не может быть короче 30 минут».
2. Range over 2 hours (10:45–13:15): «Бронь не может быть длиннее 2 часов».
3. End before or equal to start: «Окончание должно быть позже начала».
4. Overlap with a visible booking: «Уже занято» under the field that falls into it: under «Начало» when the start
   does, under «Окончание» when the end does or the range covers the booking, under both when both do.
5. A start in the passed part of today: «Нельзя бронировать прошедшее время».
6. Weekends and past dates can't be picked in the date picker.
7. Exactly 30 minutes, exactly 2 hours, 09:00 start, 18:00 end and touching bookings (11:00–12:00 after 10:00–11:00)
   are all accepted.

## 8. Time pickers

1. The lists show 09–17 (start) or 09–18 (end) and minutes 00/15/30/45; picking a value doesn't scroll the list.
2. The arrows inside a picker move it by 15 minutes; they stop at the working-day limits (start 09:00–17:45, end
   09:15–18:00) and don't open the picker.
3. Changing the start (by list or arrow) leaves the end as it is. A start moved within 30 minutes of the end shows
   «Бронь не может быть короче 30 минут» under «Окончание»; a start at or after the end shows «Окончание должно быть
   позже начала».

## 9. Editing and deleting

1. Click a future booking: the edit form opens with its values. Change the title, time or date and save: «Бронь
   изменена».
2. Move a booking so it overlaps only its own old time (10:00–11:00 → 10:30–11:30): accepted.
3. Click a booking in progress (started, not ended): it opens; the end can be extended or shortened (not before now)
   and the title changed without moving the start.
4. Click a finished booking: no form; a notification says «Завершённую бронь нельзя изменить».
5. «Удалить» asks for confirmation, then removes the booking: «Бронь удалена».

## 10. Dragging

1. Drag a future booking to another time or day: it snaps to 15 minutes and keeps its length. Resizing is not
   possible.
2. Over a weekend, the past, outside working hours or onto another booking, the booking stays at the last allowed
   spot; dropping there sends nothing.
3. On drop, a light grey veil with a spinner covers the calendar until the save finishes; nothing can be clicked
   meanwhile.
4. Finished bookings can't be dragged. A booking dragged away and dropped back on its own spot sends nothing: no veil,
   no form.
5. On a touch screen, a long press picks a booking up; a swipe scrolls the grid. Dragging near the edge scrolls it.

## 11. Server conflicts (rule 8)

1. Turn on «Имитировать конфликт» in the toolbar. Create a valid booking: the form stays open with
   «Это время уже занято. Ближайшее свободное начало — вт, 22 декабря, HH:mm», keeps every value, and the grid reloads.
2. Press «Перенести на HH:mm»: the start moves there and the duration is kept. A suggestion on another day reads
   «Перенести на 23 декабря, HH:mm» and moves the date too. Saving fails again while the switch is
   on.
3. Turn the switch off inside the form and save: it succeeds.
4. With the switch on, drag a booking: after the veil, the booking returns to its old spot and the edit form opens
   with the dropped date and times and the conflict message.
5. With the switch off, overlap a booking the grid doesn't show yet (create one in another tab, then save an
   overlapping one in the first tab without reloading): the real conflict suggests the earliest free start at or after
   the requested one, or the first free start on a following working day when that day is full.
6. Delete a booking in another tab, then save an edit of it in the first: «Эту бронь уже удалили» with «Создать новую
   с этими данными», which saves it as a new booking.
7. The switch is off after a reload; deleting ignores it.

## 12. Errors and sync

1. Block `/api/bookings` (developer tools → request blocking) and reload: an error with «Повторить» shows above the
   grid; unblock and press it.
2. Block requests after the month has loaded and wait 60 seconds: a warning says the bookings couldn't be refreshed;
   the last loaded bookings stay.
3. Change a booking in another tab: the first tab shows it within 60 seconds, or at once when the tab regains focus.
4. Switch to the next month and back: the neighbouring month opens without a loading state (it was prefetched).

## 13. Keyboard and accessibility

1. Tab through the toolbar: every control has a visible focus ring and a Russian name (the arrow buttons announce the
   month).
2. Bookings are reachable with Tab and open with Enter.
3. «Новая бронь» and the form cover every task without a mouse; the picker arrows are focusable buttons.
4. Form errors show under their fields; the server's conflict message is announced as an alert.
