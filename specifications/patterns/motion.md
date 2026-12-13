# Aether Motion

Use existing fast (180 ms), normal (350 ms), slow (500 ms) duration tokens. Use opacity and transforms, with a bounded 60 ms stagger (maximum 260 ms). Motion must not delay interaction or data insertion. Set `data-motion="off"` on an ancestor to disable these effects; honor system reduced motion. The visual documentation demonstrates table arrival and directional segmented tabs. Other components should adopt these rules only when their contracts and interaction tests are updated.

## Extended examples
Cards enter on first visibility with bounded stagger; popovers and dialogs use subtle scale and fade; step panels and disclosure content fade upward; chart bars grow and lines draw; toast exits use the fast token. Drawer retains its existing slide. Buttons compress on press and mobile sidebar uses the shared easing. Skeleton shimmer is decorative and stops after three cycles in the demo. No animation conveys essential information. The documentation toggle disables the new motion effects; system reduced motion takes precedence.

Dialog backdrop tint and blur interpolate together over the slow token, synchronized with the dialog entrance; do not rely on backdrop opacity alone.

Exit motion: drawers reverse their desktop slide or mobile sheet entrance and fade the backdrop over the slow token. Popovers and panel changes may use inert visual snapshots while semantic state closes immediately; cancel snapshots on reopening. Sidebar backdrop fades with its slide. Respect reduced motion.

Calendar and time popovers animate their real top-layer element: 350 ms entrance and 250 ms exit, with origin following above/below placement. No exit snapshots; close only after the exit duration, or immediately for reduced motion and switching calendar triggers.
