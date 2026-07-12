# Revley — Checkout Builder (Design Challenge Submission)

## What's in this folder

### `/revley-checkout-builder/`
The main deliverable — an interactive, working checkout builder mock.
- `index.html` — markup
- `styles.css` — all styling (design tokens, layouts, themes, animations)
- `script.js` — all logic (state, scoring, agent suggestions, rendering)

**To run:** open `index.html` in any browser. No build step, no dependencies to install.
Requires an internet connection on first load to fetch two Google Fonts (Manrope, IBM Plex Mono) via CDN — everything else is self-contained.

### `shopify-baseline-for-comparison.html`
A single-file recreation of Shopify's native checkout editor, built as a side-by-side
comparison baseline. Open this alongside the Revley version to see the "beat Shopify"
contrast referenced in the walkthrough.

## Feature summary (Revley version)

- **Sections panel** — add, reorder, and configure checkout sections (Contact, Express
  Checkout, Shipping, Delivery, Payment, Order Summary, and a custom Order Lookup &
  Returns block — the last of which Shopify has no equivalent for)
- **Agent panel** — a live, rules-based conversion score and a separate estimated
  payment-approval-rate metric, both driven by the merchant's current configuration.
  Suggestions are tagged by the kind of value they drive (Conversion / Retention & LTV /
  Revenue / Situational) rather than collapsed into one number, and some suggestions
  (crypto payments, layout on mobile) are intentionally caveated rather than treated as
  guaranteed wins.
- **Layout picker** — Split view (sticky order summary), Progress bar (multi-step with
  a clickable progress indicator), Accordion (single section open at a time, default
  view), and Full (single column, everything visible)
- **Theme picker** — Minimal, Bold (dark), and Warm presets — intentionally left
  unscored by the Agent, since there's no reliable data suggesting one aesthetic
  outperforms another (a tooltip on the Theme control explains this directly)
- **Desktop / Mobile preview toggle** — all layouts and themes respond correctly to
  both, with Split view specifically collapsing to single-column on mobile to match
  real responsive checkout behavior

## Assets
No external image or font files are bundled — the build uses inline SVG/CSS for all
visuals (logo marks, icons, gradients) and loads two Google Fonts from Google's CDN at
runtime. There are no local asset files to include.
