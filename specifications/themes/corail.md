# Corail · alternative theme

Corail is the optional matte, soft-UI theme established in the visual catalogue.
Atlantique remains the default palette and its existing components are unaffected.
Corail is a visual and interaction prototype for the same framework-neutral Aether
component contracts, not a separate framework adapter.

## Material and motion

- Inter, existing core and semantic roles, sage surfaces and a single coral accent.
  Both light and dark modes are available. Corail overrides semantic colors in
  `docs/corail/corail.css`; the generated base tokens are shared with Atlantique.
- Raised surfaces surround actions; recessed surfaces indicate editable controls.
  Combinations of adjacent selections use a continuous visual surface, while each
  item stays independently selectable.
- Connected Select, Combobox and MenuButton panels unfold from their control and
  fold back into it, with a continuous background and shadow. On mobile a Select
  moves the page only when neither side has enough space for its options.
- DatePicker, DateRangePicker and TimePicker share that motion when the panel can
  be attached; the calendar falls back to a full visible panel on short screens
  without internal scrolling. The chosen value previews in the field; Cancel
  restores the prior selection, Apply commits it.
- Table loading uses shaped placeholders and a single light sweep; actual rows
  appear sequentially. Reduced-motion mode retains the same usable static states.

## Source and demos

`docs/corail/index.html` is the complete interactive catalogue;
`docs/corail/products.html` demonstrates the components together. Shared,
identical static assets are referenced from `docs/`. Corail-specific component
behavior and the theme stylesheet live alongside its catalogue, so experimental
changes cannot silently alter Atlantique. The existing base token generator stays
authoritative for shared roles and scales; the extra local Corail relief and motion
values are intentionally prototype-specific.

Open the catalogue in a local static server rooted at `docs/` or visit
<https://jijitatine.github.io/aether-ui/corail/>. The original component contracts
remain authoritative for semantics and keyboard behavior. Native framework
adapters and a comprehensive accessibility audit are not claimed by this addition.
