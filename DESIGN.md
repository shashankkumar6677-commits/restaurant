---
name: Malabar Counter
description: Gothic Noir 4-color stone, mauve-taupe, textured umber, and pitch-black design system.
colors:
  ash-stone-primary: "#D1D0D0"
  mauve-taupe-secondary: "#988686"
  pitch-black-focal: "#000000"
  smoked-umber-texture: "#5C4E4E"
typography:
  display:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "3.35rem"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 800
    lineHeight: 1.15
  title:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.3
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  sharp: "4px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.pitch-black-focal}"
    textColor: "{colors.ash-stone-primary}"
    rounded: "{rounded.sharp}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.smoked-umber-texture}"
  button-secondary:
    backgroundColor: "{colors.mauve-taupe-secondary}"
    textColor: "{colors.pitch-black-focal}"
    rounded: "{rounded.sharp}"
    padding: "8px 14px"
  card-dish:
    backgroundColor: "{colors.ash-stone-primary}"
    rounded: "{rounded.sharp}"
    padding: "16px"
---

# Design System: Malabar Counter

## Overview

**Creative North Star: "Gothic Noir Canteen & Stone Pass"**

Malabar Counter runs on a strict 4-color Gothic Noir palette across every diner and staff surface. Ash Stone (`#D1D0D0`) establishes a calm, continuous primary ground; Mauve Taupe (`#988686`) carries secondary toolbars, status banners, table headers, and ticket footers; Smoked Umber (`#5C4E4E`) provides mineral-grain architectural texture (`.noir-texture`), `1px` borders, and secondary text; and Pitch Black (`#000000`) anchors every primary button, Order Ticket pill, and heading so the customer's eye goes straight to the action.

**Key Characteristics:**
- Strict 4-color invariant (`#D1D0D0`, `#988686`, `#5C4E4E`, `#000000`) with zero external accent hues
- Tactile SVG mineral-grain texture over Smoked Umber (`#5C4E4E`) structural panels
- Pitch Black (`#000000`) focal CTAs delivering `13.64:1` contrast with Ash Stone (`#D1D0D0`) text
- Geometric Indian dietary indicators (square+dot for `veg` in `#000000`, square+triangle for `non-veg` in `#5C4E4E`)

## Colors

All UI surfaces, typography, borders, badges, and interactive states derive exclusively from four swatches.

### Primary
- **Ash Stone** (`#D1D0D0`): Page ground, navbar, dish cards, form inputs, and light text over `#5C4E4E` (`5.14:1`) or `#000000` (`13.64:1`).

### Secondary
- **Mauve Taupe** (`#988686`): `#menu-board` filter toolbar, table `<thead>`, Order Ticket footer, Staff toolbar, `Live on Menu` / status confirmation banners (`6.09:1` with `#000000` text).

### Focal & Buttons
- **Pitch Black** (`#000000`): Primary buttons (`Jump to Full Menu`, `Add`, `Add to Order`, `Place Order`, `Sign In`, `Edit`, `Save Dish`), header `Order Ticket (N)` pill, active filter tabs, primary headings, and prices.

### Texture & Structure
- **Smoked Umber** (`#5C4E4E`): Hero architectural pass panel, drawer and auth headers (paired with `.noir-texture`), `1px` hairline borders, secondary copy on `#D1D0D0` (`5.14:1`), and `role="alert"` banners (`#5C4E4E` fill, `2px` `#000000` border, `#D1D0D0` text).

**The Strict Four-Color Rule.** Never introduce cobalt, gold, green, red, or stark `#FFFFFF` panels; every distinction relies on the 4-color tonal contrast and geometric iconography.

## Typography

**Display Font:** Archivo (self-hosted via `@fontsource/archivo`)
**Body Font:** Public Sans (self-hosted via `@fontsource/public-sans`)
**Label/Mono Font:** JetBrains Mono (self-hosted via `@fontsource/jetbrains-mono`)

### Hierarchy
- **Display** (800, `3.35rem` desktop / `2.25rem` mobile, line-height `1.02`, tracking `-0.02em`): Hero canteen-board headline.
- **Headline** (800, `1.875rem`, line-height `1.15`): Page headers (`Today's Menu Board`, `Staff Menu Console`, `Kitchen Order Queue`).
- **Title** (700, `1.125rem`, line-height `1.3`): Dish card titles and drawer headings.
- **Body** (400, `0.875rem`, line-height `1.5`): Descriptions, labels, and tables.
- **Label / Numeric** (600, `0.75rem`, tabular-nums): Prices (`₹260`), prep times, ticket counts, and order IDs.

**The No-Eyebrow Rule.** Section and hero headings speak directly without decorative kicker labels above them.

## Layout

Centered container (`max-w-7xl`, horizontal padding `16px` mobile / `24px` tablet / `32px` desktop) with a `64px` sticky `#D1D0D0` header. The storefront opens with an asymmetric `1.42fr / 1fr` split pairing the textured `#5C4E4E` hero panel with the featured dish pass on `#D1D0D0`, flowing into a unified `#988686` filter toolbar and 3-column menu grid below.

## Elevation & Depth

Surfaces are flat (`box-shadow: none`). Separation between `#D1D0D0` canvas, `#D1D0D0` cards, `#988686` bands, and `#5C4E4E` blocks relies on `1px solid #5C4E4E` hairline borders and surface value contrast. Slide-over drawers use a `55%` `#000000` backdrop scrim.

## Shapes

Sharp `4px` corners (`rounded-[4px]`) govern cards, buttons, inputs, tables, and architectural hero blocks. Full-round pills (`9999px`) are used on the `Order Ticket (N)` header button and course/category filter chips. `.ticket-perforated-top` cuts `#D1D0D0` notches cleanly out of the `#5C4E4E` drawer header seam.

## Components

### Buttons
- **Shape:** Sharp `4px` radius (`9999px` on `Order Ticket (N)` pill).
- **Primary / Focal:** `#000000` fill with `#D1D0D0` bold text, transitioning to `#5C4E4E` on hover.
- **Secondary:** `#988686` fill with `#000000` bold text and `1px solid #5C4E4E` border.

### Cards / Containers
- **Background:** `#D1D0D0` with `1px solid #5C4E4E` outer border, `1px solid #5C4E4E` image seam, and `1px solid #988686` footer divider.

### Dietary Indicator
- **Veg:** `#000000` hollow square containing a solid circle + `VEG` label.
- **Non-Veg:** `#5C4E4E` hollow square containing a solid triangle + `NON-VEG` label.

### Inputs / Fields
- **Style:** `#D1D0D0` fill, `1px solid #5C4E4E` border, `#000000` text, `#5C4E4E` placeholder (`5.14:1`), `2px solid #000000` focus-visible outline.

## Do's and Don'ts

### Do:
- **Do** put `#000000` on every primary customer action so the eye lands directly on what to click.
- **Do** use `.noir-texture` (`#5C4E4E` + SVG fractalNoise) on hero and drawer headers for tactile depth.
- **Do** keep `font-variant-numeric: tabular-nums` on every `₹` price and stepper count.

### Don't:
- **Don't** introduce colors outside `#D1D0D0`, `#988686`, `#5C4E4E`, and `#000000`.
- **Don't** add drop shadows, glassmorphism, or decorative eyebrow labels above headings.
- **Don't** use green/red dots that break the 4-color Gothic Noir system—rely on the square+circle / square+triangle symbols.
