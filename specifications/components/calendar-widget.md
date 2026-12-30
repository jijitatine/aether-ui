# CalendarWidget

## Purpose
An inline agenda card for browsing dates and the daily schedule, not a form DatePicker.
Compose the CalendarWidget with the Card, segmented Tabs motion and DatePicker's
local-date conventions. It has no popup, confirmation or submitted form value.

## API (framework-neutral)
- `date`: selected local calendar date in ISO YYYY-MM-DD (default: today).
- `view`: week or month (default: week); weeks are Monday-first in the French demo.
- `events`: array of {date, title, time?}, where date is ISO and optional time is HH:mm.
- `onChange({date, view})`: fires on selection, view or period changes.
- `onAdd(date)`: optional consumer-provided action to create an event. The widget
  itself neither fetches nor persists agenda data.
- The documentation's optional add-event form uses the shared [TimePicker](time-picker.md)
  control of the active theme, not a native web time input. An empty value is valid;
  users can clear a previously confirmed time. Reset/dismiss the picker and its
  draft when closing the event form or switching dates.

## Layout and motion
Display the selected day prominently with the weekday and month/year, a two-state
segmented control, previous/next navigation, a shortcut to today, and the day's events.
Mark dates with events using a visible dot and an accessible event count. Distinguish
the current date from the selection (border and accessible state).
Use one 7-column grid for both views. Week view reveals only the selected week;
month view reveals the actual 4–6 calendar weeks, including adjacent-month dates.
The same selection indicator translates horizontally and vertically behind day cells,
without fading out or rebuilding on same-grid selection. The grid viewport animates
its height and offsets the selected week, so the surrounding card and agenda move
continuously with the content. Use normal (350 ms) motion with a decelerating
curve; date typography may fade briefly. Honor reduced motion and data-motion="off".
When a month boundary requires replacing the date grid, synchronize immediately.

## States and accessibility
Default, hover, pressed, selected, current day, date outside visible month, keyboard
focus, and empty or populated agenda. Interactive controls use native buttons, pressed
states, accessible names, and a roving tab stop among visible day cells. Arrow keys
move by day/week, Home/End move to the week bounds, Page Up/Down move by month, and
Shift+Page Up/Down move by year. Enter/Space activate buttons. Focus remains on the
selected visible cell when navigating with the keyboard. In week mode clipped rows
are inert and hidden from assistive technology. Date and agenda changes are announced.
Previous/next moves by the current view period, clamping the date for short months.

Use existing semantic surface, text, border, accent, glass material, spacing,
radius, display typography and motion tokens. Only the elevated outer card may
use translucent material; its dense calendar is opaque. Support light/dark,
reduced transparency, an opaque backdrop fallback, narrow widths and touch.
The web demo composes shared segmented Tabs, icon buttons, Button variants,
TextField and TimePicker; the active theme supplies their appearance. The outer
card adopts the theme material; the day grid keeps its single sliding indicator. Framework adapters remain out of scope.
