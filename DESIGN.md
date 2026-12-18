---
version: alpha
name: AxetPro Admin
description: Multi-module operations dashboard design system for Saudi fleet, human resources, and heavy-equipment management.
omitted:
  - section: spacing
    reason: "No custom spacing scale is defined in the governing stylesheet; layout relies on standard Tailwind spacing utilities."
colors:
  canvas: "#F2F4F3"
  card: "#FFFFFF"
  ink: "#141D29"
  muted: "#52606D"
  line: "#D8DFDD"
  brand: "#0F6B5E"
  brand-strong: "#0A5248"
  brand-deep: "#0B4A41"
  brand-soft: "#E8F3F1"
  brand-mid: "#7CB9B0"
  brand-neutral: "#D8DFDD"
  accent: "#B66E52"
  highlight: "#D5EAE6"
  sidebar: "#202B3A"
  sidebar-active: "#2B394D"
  sidebar-muted: "#B8C4D0"
  header: "#FFFFFF"
  status-ok: "#166534"
  status-ok-bg: "#ECFDF3"
  status-warn: "#9A4D09"
  status-warn-bg: "#FEF7EC"
  status-danger: "#B42318"
  status-danger-bg: "#FEF3F2"
  status-muted: "#475569"
  status-muted-bg: "#EDF1F0"
  chart-1: "#0F6B5E"
  chart-2: "#202B3A"
  chart-3: "#B66E52"
  chart-4: "#C27803"
  chart-5: "#52606D"
  chart-6: "#9AA5B1"
typography:
  sans:
    fontFamily: IBM Plex Sans
  display:
    fontFamily: Barlow Semi Condensed
rounded:
  md: 6px
  lg: 8px
motion:
  fast:
    duration: 140ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  normal:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  slow:
    duration: 260ms
    delay: 0ms
    timingFunction: cubic-bezier(0.22, 1, 0.36, 1)
  icon-swap:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    height: 40px
  button-primary-hover:
    backgroundColor: "{colors.brand-strong}"
  button-secondary:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: 40px
  button-secondary-hover:
    backgroundColor: "{colors.brand-soft}"
  button-danger:
    backgroundColor: "{colors.status-danger}"
    textColor: "#FFFFFF"
    rounded: "{rounded.md}"
    height: 40px
  input-field:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: 44px
  panel:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  command-bar:
    backgroundColor: "{colors.sidebar}"
    textColor: "{colors.sidebar-muted}"
    height: 58px
  command-bar-active:
    backgroundColor: "{colors.sidebar-active}"
    textColor: "#FFFFFF"
  sub-nav:
    backgroundColor: "{colors.header}"
    textColor: "{colors.muted}"
    height: 44px
  link:
    textColor: "{colors.brand-deep}"
  badge-ok:
    backgroundColor: "{colors.status-ok-bg}"
    textColor: "{colors.status-ok}"
    rounded: "{rounded.md}"
  badge-warn:
    backgroundColor: "{colors.status-warn-bg}"
    textColor: "{colors.status-warn}"
    rounded: "{rounded.md}"
  badge-danger:
    backgroundColor: "{colors.status-danger-bg}"
    textColor: "{colors.status-danger}"
    rounded: "{rounded.md}"
  badge-muted:
    backgroundColor: "{colors.status-muted-bg}"
    textColor: "{colors.status-muted}"
    rounded: "{rounded.md}"
---

## Overview

AxetPro Admin is a multi-tenant operations workspace for Saudi fleet, human resources, and heavy-equipment companies managing up to 500 vehicles per tenant. The interface follows a data-first dispatch ledger aesthetic: cool mineral neutral grounds, pure white content sheets, a dark steel command chrome matched to the AxetPro brand mark, and a high-contrast operations pine accent reserved for primary actions and active navigation state.

## Colors

Use only the semantic palette tokens defined in frontmatter; do not invent one-off colors in components or pages.

- **Surfaces (`canvas`, `card`, `line`):** Place page content on `canvas` and structured ledgers, forms, and tables on `card`, separated by `line` rules.
- **Command Chrome (`sidebar`, `sidebar-active`, `sidebar-muted`):** Reserve `sidebar` for the top command bar and the focal readiness anchor block on module dashboards so the AxetPro dark wordmark sits flush with the header ground.
- **Primary Brand (`brand`, `brand-strong`, `brand-deep`, `brand-soft`, `brand-mid`):** Apply `brand` to primary calls to action, active module underlines, and focus rings. Use `brand-soft` for hover tints and `brand-deep` for inline text links to preserve WCAG AA contrast.
- **Secondary Accent (`accent`):** Use sparingly for high-visibility notification counts and secondary chart differentiation derived from the AxetPro mark.
- **Semantic Statuses (`status-ok`, `status-warn`, `status-danger`, `status-muted`):** Pair each foreground token with its matching background surface token across badges and alerts. Reserve `status-danger` for expired, overdue, failed, rejected, or suspended states and `status-warn` for expiring soon, due soon, unpaid, or open obligations.
- **Data Visualization (`chart-1` through `chart-6`):** Assign chart series in token order so fleet, cost, workforce, and equipment visualizations share one cohesive industrial palette.

## Themes

Light mode is the default theme and its values are recorded in YAML frontmatter. Dark mode switches the semantic palette when active. This table documents the dark-mode token overrides for reference only and does not make the YAML frontmatter theme-aware.

| Token | Dark Value |
| --- | --- |
| `canvas` | `#0E151E` |
| `card` | `#141E2B` |
| `ink` | `#F1F5F4` |
| `muted` | `#98A6B5` |
| `line` | `#243244` |
| `brand` | `#1F9D8B` |
| `brand-strong` | `#178273` |
| `brand-deep` | `#5EEAD4` |
| `brand-soft` | `#132C2B` |
| `brand-mid` | `#1F6F65` |
| `brand-neutral` | `#243244` |
| `accent` | `#C98265` |
| `highlight` | `#163B38` |
| `sidebar` | `#16202C` |
| `sidebar-active` | `#223042` |
| `sidebar-muted` | `#A9B8C7` |
| `header` | `#141E2B` |
| `status-ok` | `#4ADE80` |
| `status-ok-bg` | `#082B19` |
| `status-warn` | `#FBBF24` |
| `status-warn-bg` | `#3B2006` |
| `status-danger` | `#F87171` |
| `status-danger-bg` | `#3D1010` |
| `status-muted` | `#CBD5E1` |
| `status-muted-bg` | `#1E293B` |
| `chart-1` | `#2DD4BF` |
| `chart-2` | `#94A3B8` |
| `chart-3` | `#D49174` |
| `chart-4` | `#F59E0B` |
| `chart-5` | `#64748B` |
| `chart-6` | `#334155` |

## Typography

- **Display (`display`):** Use for page titles, section headings, and large headline operational numerals.
- **Interface & Ledger (`sans`):** Use for navigation, forms, body copy, and data tables.
- **Tabular Numerals:** Apply tabular lining figures to all currency amounts, odometer and meter readings, counts, dates, and table columns so numbers align vertically.
- **Casing & Line Length:** Write headings, table headers, navigation items, and status labels in plain sentence case rather than all caps. Constrain prose descriptions to comfortable reading widths under 80 characters.
- **Data Formatting:** Format dates as `DD/MM/YYYY` in Riyadh time, currency in Saudi Riyals as `SAR 1,250.00`, distance in kilometers (`km`), and Saudi mobile numbers as `+966 5X XXX XXXX`.

## Layout

- **Two-Band Operations Shell:** Anchor the top command bar (`sidebar` ground) with the AxetPro wordmark, module switchers (Fleet Management, Human Resources (HR), Equipment Management), global search, alert popover, account menu, and the module's contextual primary action. Place a single-row white sub-navigation strip directly beneath on desktop viewports, collapsing into a structured mobile drawer on narrow screens.
- **Split Command Header:** Lead module overview dashboards with a unified framed band combining a dark `sidebar` readiness anchor on the left and a ruled white telemetry grid with an operational status bar on the right.
- **Asymmetric Workspace Grids:** Structure dashboard bodies as asymmetric desktop grids pairing primary operational ledgers and charts with priority action queues or yard-readiness lists, stacking cleanly on tablet and mobile breakpoints.
- **Responsive Data Tables:** Render dense tabular data in full tables on desktop and convert rows into key-value stacked items on mobile screens.

## Elevation & Depth

- **Borders for Structure, Shadows for Elevation:** Use `line` borders to separate layout regions, table rows, and ruled telemetry cells. Use layered pure-neutral transparent shadows on interactive controls, floating popovers, and elevated board cards instead of heavy tinted drop shadows.
- **Image Outlines:** Apply a subtle pure-neutral inner outline to photographic media so thumbnails separate cleanly from both light and dark surfaces.
- **Motion Restraint:** Use interruptible transitions with explicit property lists for interactive state changes, subtle press scaling on actionable controls (with a static opt-out where motion distracts), and contextual crossfade swaps on stateful toggle icons while skipping animations on initial render. Honor reduced-motion preferences globally.

## Shapes

- Use small, consistent rectangular radii (`md` for buttons, inputs, tabs, and badges; `lg` for panels and primary surfaces).
- Maintain concentric corner geometry on nested elements so outer containers accommodate inner radius plus padding rather than repeating identical corner radii across nested boundaries.
- Never use pill-shaped buttons.

## Components

- **Buttons:** Provide primary, secondary, danger, and ghost variants with tactile press feedback, visible keyboard focus outlines, and optical leading padding when paired with an icon.
- **Status Badges:** Map status codes consistently across every module (`Valid`, `Expiring soon`, `Expired`, `OK`, `Due soon`, `Overdue`).
- **Data Tables:** Use sentence-case column headers, subtle row hover tinting, tabular numeric alignment, and explicit empty states when no rows match.
- **Icons:** Use a single outline icon set inheriting foreground color, matching stroke weight to adjacent text weight (lighter strokes beside regular text, medium strokes beside medium labels, bolder strokes beside semibold headings).
- **Feedback States:** Every data view must handle loading (layout-matched skeletons where possible), error (with retry), and empty (with clear next action) states.
- **Collapsible Panels & Toggle Icons:** Animate drawer reveals and toggle icon swaps smoothly without animating default states on first render.

## Do's and Don'ts

- Do scope every screen and action to clear operational labels written in active voice and plain English.
- Do support Excel (`.xlsx`) export with active filters applied on list pages and reports.
- Do maintain visible keyboard focus indicators and respect reduced-motion preferences across all interactive controls.
- Don't use purple gradients, glowing shadows, ubiquitous glassmorphism, or gradient text.
- Don't use pill-shaped buttons.
- Don't use em dashes in UI text, labels, placeholders, emails, SMS templates, or documentation; use commas, colons, periods, or hyphens instead.
- Don't include "Made with AI" badges, sparkle icons, AI-generated stock imagery, unapproved emoji, or generic marketing filler copy.
- Don't animate all CSS properties or overuse `will-change` on interactive elements.
- Don't invent ad-hoc colors outside the semantic tokens defined in frontmatter.
