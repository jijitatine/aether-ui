# Dialog

## Purpose
Reusable framework-neutral Dialog component.

## API
- `variant`: informational, confirm, destructive
- `size` or `density`: small, medium, large
- `disabled`: boolean where applicable

## States
open, closed, loading

## Behavior and accessibility
Use native semantics where possible. Keyboard operability, visible focus, accessible naming and correct disabled behavior are mandatory. Never rely on color alone. Ensure light/dark contrast. Use semantic tokens and respect reduced motion.

## Implementation guidance
Adapt the contract to platform idioms; preserve documented semantics and behavior. Add component-specific interaction tests before publishing.

## Opening motion
On opening, fade the backdrop tint from transparent and interpolate its blur from zero to the semantic glass material blur. In parallel fade the dialog from transparent with a subtle upward translation and scale. Both use the slow duration token (500 ms). Preserve native modal focus, immediate interaction and reduced-motion behavior. Drawer retains its own entrance.

On close, reverse the dialog and backdrop animations before native close, including Escape and method=dialog submissions. Preserve return values and native focus restoration; reduced motion closes immediately.

Use a dedicated 350 ms exit animation with opacity, 12 px downward translation and scale to 95%, synchronized with backdrop fade and blur removal. Keep the native dialog open until the exit completes. Respect reduced motion.
