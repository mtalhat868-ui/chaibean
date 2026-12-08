# ChaiBean Frontend — Design System & Architecture

ChaiBean's public storefront is built with **React 19**, **Vite 8**, **Tailwind CSS v4**, **Motion**, and **Lucide Icons**.

## Design System Overview

All visual tokens live in [`src/styles/tokens.css`](src/styles/tokens.css) and are mapped into Tailwind v4 via `@theme inline` in [`src/index.css`](src/index.css).

### 1. Color Themes
- **Morning Cream (Light Mode, `:root`)**: Warm paper (`#FBF6EE`), crisp white surfaces (`#FFFFFF`), espresso ink (`#1E120B`), muted warm brown (`#6B5645`), copper amber primary (`#B4531A` → `#7A2E0B`), saffron highlight (`#E9A23B`), and cardamom green (`#5E7A4F`) for live status indicators.
- **Midnight Roast (Dark Mode, `html.dark`)**: Deep roast canvas (`#0E0907`) with subtle candlelight radial glow (`rgba(42, 20, 10, 0.42)`), elevated roast surfaces (`#1A110D`, `#241812`), warm cream text (`#F6EBDD`), and warm copper/amber accents (`#E08A4A`, `#F2C46D`).

To customize colors, edit the CSS custom properties in `src/styles/tokens.css`.

### 2. Typography
- **Display Serif**: `Fraunces` (loaded via Google Fonts in `index.html`, with `Playfair Display` fallback).
- **Body / UI Sans**: `Plus Jakarta Sans` (with `Inter` / `system-ui` fallback).
- Fluid headings use `clamp()` (`--text-hero`, `--text-h1`, `--text-h2`, `--text-h3`).

### 3. Swapping Images
- **Hero Showcase Drinks**: Edit `HERO_DRINKS` in `src/pages/Home.jsx` and `public/iced-latte-hero.jpg`.
- **Menu Fallbacks**: Edit `PRODUCT_IMAGE_FALLBACKS` and `CATEGORY_FALLBACKS` in `src/lib/imagePlaceholders.js`.
- **Unified Color Grade**: All photography uses the `.cb-photo` class (`filter: var(--photo-filter)`), ensuring consistent warm film highlights across external and local assets.

### 4. Reusable UI Kit (`src/components/ui/`)
- `Button` — Primary, ghost, outline, secondary, danger, icon variants with optional `magnetic` pointer pull.
- `Chip` — Pill filter/selection buttons.
- `FloatingInput` — 54px floating-label inputs with inline validation.
- `Stepper` — Accessible 44px quantity/guest steppers.
- `SheetModal` — Drag-to-dismiss bottom sheet on mobile, centered modal on desktop with focus trap and ESC close.
- `Marquee` — Infinite editorial text band with coffee-bean separators.
- `SectionHeading` — High-contrast eyebrow + fluid serif title with italic accent.
- `ThemeToggle` — Sun/moon morph with circular View Transitions API reveal.
- `Rating` — Saffron star rating display.
- `Preloader` — Brief (< 1s) steam-rising cup preloader on initial session load.
- `CustomCursor` — Desktop pointer indicator for `[data-cursor]` targets.

## Scripts

```bash
npm run dev      # Start Vite dev server
npm run test     # Run Vitest unit tests
npm run lint     # Run ESLint
npm run build    # Production build to dist/
```
