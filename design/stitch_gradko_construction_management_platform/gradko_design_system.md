---
name: "Gradko — Digitalni gradbeni dnevnik"
description: "Industrial-grade, high-clarity design system for Slovenian construction site management, daily activity logging, and official reporting."
---

## Overview

**Gradko** is a modern, utilitarian web application designed for small and medium-sized Slovenian construction companies, site managers (*vodje gradbišč*), and supervisors (*nadzorniki*). The interface prioritizes legibility in bright outdoor conditions, rapid data entry on site, and clear document hierarchy for daily construction reports.

The visual language follows a **Corporate / Modern** industrial aesthetic: crisp white work surfaces (`#FFFFFF`) resting on a cool slate canvas (`#F1F5F9`), anchored by high-visibility industrial safety orange (`#B45309`) for primary actions and deep slate (`#1E293B`) for typography. Gradients, heavy drop shadows, decorative flourishes, and emojis are strictly prohibited.

## Colors

The palette preserves the exact brand and surface colors required for field legibility and WCAG AA contrast compliance. Status colors (`success`, `warning`, `error`, `info`) are strictly semantic and always paired with text labels.

- **Primary (`#B45309`):** Industrial orange for primary CTAs, active navigation indicators, and key brand accents. Paired with `#FFFFFF` (`on-primary`) for a 5.02:1 contrast ratio.
- **Background (`#F1F5F9`) & Surface (`#FFFFFF`):** Cool slate page canvas with crisp white cards, forms, and tables separated by 1px borders.
- **Text (`#1E293B`):** Deep slate for primary headings and body copy, paired with `#475569` (`on-surface-muted`) for secondary metadata.

```yaml
colors:
  primary: "#B45309"
  on-primary: "#FFFFFF"
  primary-hover: "#9B4500"
  on-primary-hover: "#FFFFFF"
  primary-container: "#FFEDE5"
  on-primary-container: "#532200"
  background: "#F1F5F9"
  on-background: "#1E293B"
  surface: "#FFFFFF"
  on-surface: "#1E293B"
  surface-subtle: "#F8FAFC"
  on-surface-subtle: "#334155"
  surface-variant: "#E2E8F0"
  on-surface-variant: "#334155"
  on-surface-muted: "#475569"
  outline: "#CBD5E1"
  outline-strong: "#94A3B8"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#003916"
  warning: "#904D00"
  on-warning: "#FFFFFF"
  warning-container: "#FFEDE3"
  on-warning-container: "#4D2600"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#690005"
  info: "#00497E"
  on-info: "#FFFFFF"
  info-container: "#EAF1FF"
  on-info-container: "#001D36"
```

## Typography

All interface typography uses **Inter** for clean geometric legibility across tables, forms, and mobile viewports. Numeric figures in KPI cards, hours, dates, and material quantities use `tabular-nums`. Icons use **Material Symbols Outlined** in uniform outline weight (`FILL 0`), except for the custom inline SVG Gradko helmet logo.

```yaml
typography:
  display-md:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
```

## Layout & Spacing

The application uses a persistent `256px` left sidebar on desktop (`lg:` and above) paired with a fluid main content area (`max-w-[1200px]`), and a compact sticky top bar with a slide-over navigation drawer on mobile viewports.

All margins, padding, and grid gaps strictly adhere to the **8px base spacing system** (`8px`, `16px`, `24px`, `32px`).

```yaml
spacing:
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
```

## Elevation & Depth

Gradko uses a flat, structural layering model:
- **Canvas (`background` `#F1F5F9`):** Base layer behind cards and tables.
- **Work Surface (`surface` `#FFFFFF`):** Cards, forms, modals, and data tables with a crisp `1px solid` `outline` (`#CBD5E1`) border.
- **No excessive shadows or gradients:** Elevation is communicated through surface contrast and clean hairline borders.

## Shapes

All interactive controls, inputs, cards, alerts, and containers use a uniform **8px** border radius (`rounded` / `rounded-lg`), reinforcing the structured, architectural feel of construction documentation.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 8px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp, functional, and restrained. Only `color`, `background-color`, `border-color`, `opacity`, and `transform` are animated.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Language:** 100% Slovenian across all navigation, labels, statuses, placeholders, validation errors, confirmation dialogs, and demo data.
- **Tone:** Direct, professional, field-ready. Avoid marketing fluff.
- **Capitalisation:** Sentence case for headings, buttons, and labels (e.g., *Nov dnevni vnos*, *Shrani vnos*, *Izvozi PDF*).
- **Dates & Units:** Slovenian date format (`DD. MM. YYYY`, e.g. `28. 11. 2026`), 24-hour time, and standard metric units (`m³`, `t`, `kg`, `m²`, `kos`, `ur`).
- **States:** Every list, form, and action includes clear Slovenian validation feedback, loading states (*Nalaganje podatkov ...*), empty states with a primary next step, and confirmation dialogs before destructive actions.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
