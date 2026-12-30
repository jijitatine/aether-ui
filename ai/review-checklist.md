# Aether UI review checklist

## Source compliance

- [ ] Relevant component and pattern contracts were read and named.
- [ ] Component API, variants, sizes, and states match the specifications.
- [ ] Semantic tokens are used throughout product UI.
- [ ] No undocumented token, variant, or interaction was introduced silently.
- [ ] Generated token outputs were rebuilt rather than edited directly.
- [ ] Glass surfaces use the documented semantic roles and core material tokens.

## Interaction and states

- [ ] Default, hover, pressed, focus-visible, disabled, and loading states are covered where applicable.
- [ ] Empty, error, success, destructive, selected, and read-only states are covered where applicable.
- [ ] Repeated actions are prevented while loading or disabled.
- [ ] Focus is moved, contained, and restored correctly for overlays and dynamic flows.
- [ ] Status and validation changes are announced when needed.

## Accessibility

- [ ] Native semantics are used wherever possible.
- [ ] Every control has a persistent accessible name.
- [ ] Keyboard navigation and visible focus are complete.
- [ ] Meaning never relies on color alone.
- [ ] Contrast is audited for every text/background and state pairing.
- [ ] Translucent content remains legible over the lightest and darkest supported backgrounds.
- [ ] Touch targets and spacing remain usable.
- [ ] Content remains usable at 200% zoom and with larger text.
- [ ] Web pages suppress accidental double-tap zoom without disabling pinch zoom
  or interfering with component-specific touch gestures.

## Adaptability and quality

- [ ] Light and dark themes were checked.
- [ ] Mobile, intermediate, and wide layouts were checked.
- [ ] Reduced-motion preferences are respected.
- [ ] Reduced-transparency and no-`backdrop-filter` fallbacks remain fully usable.
- [ ] Glass expresses layer hierarchy and is not stacked decoratively across dense content.
- [ ] Content works with long labels and realistic data.
- [ ] Business logic remains separate from visual components.
- [ ] Relevant automated tests and build commands pass.

## CalendarWidget (when applicable)

- [ ] The same indicator slides between dates; week/month transitions resize the card without remounting visible dates.
- [ ] Cross-month dates, short and long months, keyboard navigation, event markers and empty agenda are checked.
- [ ] The event form uses the active theme's shared TimePicker; cancel preserves
  the confirmed time, clear/reset restores an empty value, and date/form changes
  dismiss the shared popover.


## WeatherWidget (when applicable)

- [ ] The three views switch sequentially, including rapid selections, with a sliding tab indicator and no overlapping panels.
- [ ] High/low series share a scale, missing values are gaps, and all seven exact values are available through named day buttons.
- [ ] Brightness changes the local screen illumination without dimming text contrast; reduced transparency and motion are honored.
- [ ] Data is supplied by the host; demo measurements are labelled fictitious, and unavailable measurements are not invented.

## Widget theme composition

- [ ] Calendar and weather controls use the existing Button, segmented Tabs, TextField, TimePicker, Slider and Badge styles where applicable, without local visual resets. Check Atlantique and Corail in light/dark.

## TimePicker (when applicable)

- [ ] Hour and minute inputs have full-height joined minus/plus segments, no internal gap, and visible inset keyboard focus. Pressed feedback does not shrink or detach the buttons. Corail has one continuous raised surface including the number field, with inset relief only while a step button is pressed.
