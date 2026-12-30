# TimePicker

## Purpose

Select one local clock time for a form.

| Option | Description |
| --- | --- |
| `name`, `label` | Field name and persistent visible label. |
| `value` | A local time (`HH:mm` at minute precision) or an empty value. |
| `min`, `max` | Optional inclusive bounds in the same time format. |
| `step` | Optional increment in seconds on the web. The default is 60 seconds. |
| `required`, `disabled`, `readOnly` | Form states exposed on the visible trigger; validate the stored value in the application. |
| `description`, `error` | Optional instructions or a validation message associated with the field. |

Use the Aether time popover on the web with direct numeric hour and minute fields,
increment/decrement controls, quarter-hour minute shortcuts, and explicit Cancel/Apply
actions. Treat each numeric field and its two step buttons as one continuous
control: one outer rounded perimeter, zero internal gap or padding, and full-height
end segments. Atlantique uses subtle straight dividers; Corail uses one raised
surface, with the numeric field and both end segments at the same elevation.
Apply Corail's existing lighting and raised shadow to the whole control, not
to individual segments; use inset relief only on the actively pressed end.
Keep the end segments joined even while pressed or focused, with a visible
inset focus indicator. Preserve the active
theme's semantic surfaces and the existing direct input and keyboard behavior.
The web demo uses 24-hour display and minute precision, validates hours 00–23
and minutes 00–59, and previews the draft in the trigger before confirmation. Cancel,
Escape, and outside dismissal preserve the previous stored value and visible label.
The same shared web popover supports dynamically inserted triggers: each trigger
uses `data-time-input` pointing to its own hidden value input. Owners that remove,
hide or reset their field may call `AetherTimePicker.dismiss(trigger)` to cancel
the draft and immediately release the popover. Optional owners can clear the
stored value and restore their empty label without inventing a default time.
Use the same connected opening and closing motion as the calendar where space permits;
otherwise fit the entire picker within the visual viewport. Native apps may use their
platform picker. Store a local clock time without
a time zone. When scheduling an instant, resolve the date, time, and applicable
time zone in the application. Use seconds in the value only when the use case
requires sub-minute precision.

Provide keyboard and touch access, visible focus, and a text message for validation
errors. Associate the label and message with the input. Set `aria-invalid` when
showing a validation error. Use semantic surface, border, text, accent, and
danger tokens for the field in both themes.

See [DatePicker](date-picker.md) for calendar date selection.
