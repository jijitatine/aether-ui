# WeatherWidget

## Purpose
A compact weather instrument for dashboards. Compose Card, segmented Tabs, Chart
and native Slider with the active Aether theme appearance. It is not a weather
service and does not request the user's location, call an API or persist settings.

## API (framework-neutral)
- `location`: display name provided by the host.
- `current`: optional {temperature, feelsLike, condition, icon, high, low, wind}
  (temperatures in °C, wind in km/h). Supported decorative icons: sunny, cloudy,
  partly-cloudy. The textual condition is authoritative.
- `forecast`: optional seven ordered {day, label?, high, low} objects. The host
  supplies consecutive local days and localized labels. Missing numeric values
  are null; never extrapolate them.
- `air`: optional {index, label, scaleLabel, level, tone, pm25, co2, humidity,
  pressure}. The host defines the index and its interpretation, and supplies
  a level (0–4) for a five-segment scale, tone (success, warning, danger),
  PM2.5 in µg/m³, CO₂ in ppm from a sensor, humidity in %, pressure in hPa.
  Missing measurements are displayed as an em dash; the UI does not calculate
  an index or interpret measurements.
- Options: `view` (today, week or air; today by default), `brightness` (0–100,
  default 65), `demo` (default false), optional `status` (loading or error),
  and `onChange({view, dayIndex, brightness})`. An absent forecast or air object
  shows the corresponding unavailable state; the host can remount on data update.
- Web demo: `AetherWeatherWidget.create(element, data, options)` returns
  `setView(view)`, `setBrightness(number)` and `destroy()`. Mount once per
  element, destroy before remounting. No framework package adapter is provided.

## Layout and motion
The card contains an opaque instrument screen, three equal-width segmented tabs
and a native brightness slider. Current weather emphasizes the temperature and
condition; a two-series chart displays seven daily maximum/minimum temperatures;
the third view groups air measurements. Chart point readouts and the named
day buttons provide the same data in text. Both series share the scale; missing
points interrupt the curve. The highlight travels between day columns and its
marker moves with the selected maximum. Selecting a day changes the nearby
readout without hiding any values. Drag/hover on the chart explores days; buttons
remain available to touch and keyboard. Retain the last selected day.

Use fast (180 ms) directional exit then entry, as in Tabs. Resolve rapid input
to the latest selection without overlapping outgoing and incoming panels.
The selected indicator and chart highlight translate with normal (350 ms)
motion. Reserve the tallest view's intrinsic height to avoid layout jumps.
Brightness changes the screen's ambient gradient and native slider fill, not
device brightness or text opacity. The setting is local to the widget.
Honor reduced motion, data-motion="off", reduced transparency and forced colors.

## States and accessibility
Ready, loading/unavailable current weather, absent forecast or air measurements,
selected tab/day, hover, pressed and focus-visible. Tabs use tablist, tab,
tabpanel, arrow/Home/End navigation; inactive panels are inert and hidden
from assistive technology. Day buttons expose full labelled values and pressed
states. Brightness has a persistent name and percentage, keyboard controls and
a visible focus ring. The chart drawing is decorative because the exact values
are visible and keyboard accessible. Chart exploration preserves vertical scrolling
and pinch zoom. All status labels are text, never color alone.

Use existing Aether semantic surface, border, accent, status and text roles,
spacing, radius, typography and duration tokens. No new tokens are required.
The controls use shared segmented Tabs, Button, Slider and Badge styles; the
outer card uses the active theme material. The instrument screen remains opaque. The screen gradient is decorative and has an opaque fallback.
The catalogue uses explicitly fictional sample data for Aix-en-Provence.
