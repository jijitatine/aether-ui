# Tabs

## Purpose
Reusable framework-neutral Tabs component.

## API
- `variant`: underline, segmented
- `size` or `density`: comfortable, compact
- `disabled`: boolean where applicable

## States
selected, disabled, focus-visible

## Behavior and accessibility
Use native semantics where possible. Keyboard operability, visible focus, accessible naming and correct disabled behavior are mandatory. Never rely on color alone. Ensure light/dark contrast. Use semantic tokens and respect reduced motion.

## Implementation guidance
Adapt the contract to platform idioms; preserve documented semantics and behavior. Add component-specific interaction tests before publishing.

## Motion and segmented appearance
The segmented variant uses an equal-width sliding semantic surface indicator and a muted track. The selected panel enters with a short directional fade. Preserve the underline variant, keyboard navigation and hidden inactive panels. Disable transitions for reduced motion or `data-motion="off"`.

Tab panel transitions are sequential: fade and translate the outgoing panel for 180 ms, hide it, then reveal the incoming panel. Rapid selections resolve to the latest requested tab. Do not use overlay exit snapshots for tab panels. Reduced motion skips the transition.
