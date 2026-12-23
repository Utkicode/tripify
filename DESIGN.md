---
name: "TravelCFO — Maritime Ledger"
description: "A crisp fintech-meets-travel design system for collaborative trip planning, INR group expense ledgers, AI travel advice, and internal ops consoles."
---

## Overview

TravelCFO ("Plan smarter. Spend in control.") unifies a mobile-first consumer PWA for collaborative trip planning and INR (`₹`) group expense ledgers with desktop-responsive views and internal Admin/Developer operations consoles.

The visual language pairs **Maritime Cobalt** (`primary`: `#00355F`) and **Crisp Teal** (`secondary`: `#006A61` / `accent`: `#0D9488`) over cool alabaster surfaces (`#F9F9FE`) in light mode and deep slate layers (`#111317`) in dark mode. Every monetary figure, percentage, date, and counter uses tabular monospace figures (`JetBrains Mono`) with `tabular-nums`.

## Category Palette

- **Transport**: `#2563EB`
- **Stay**: `#7C3AED`
- **Food**: `#D97706`
- **Activity**: `#059669`
- **Misc**: `#475569`
- **Settlement**: `#0D9488`
- **Error / Over Budget**: `#BA1A1A` (light) / `#FFB4AB` (dark)

## Typography

- **Display / Headlines**: `Plus Jakarta Sans` (600–800)
- **UI / Body / Labels**: `Inter` (400–700)
- **Money / Numbers / Dates**: `JetBrains Mono` (500–700, `tabular-nums`)

## Layout

- **Consumer Mobile (`< md`)**: Centered mobile-first column, sticky `h-16` header, fixed 4-tab bottom navigation (`Home`, `Trips`, `Spent`, `Profile`), safe-area bottom inset padding, `>= 44px` touch targets.
- **Consumer Desktop (`md+`)**: Responsive `max-w-6xl` workspace with sticky top navigation header, multi-column grids (`8/4` Dashboard, `3-col` Trips, `8/4` Trip Workspace with persistent summary aside, `4/8` Global Spent, `5/7` Profile).
- **Operations Consoles (`/admin`, `/developer`)**: Responsive sidebar/header workspace with tables, filter chips, charts, and slide-over detail drawers.
