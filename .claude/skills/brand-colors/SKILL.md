---
name: brand-colors
description: Dev-tools brand color rules. Use whenever you design, build or edit any UI (tool components, pages, Tailwind classes, SCSS modules, inline styles, SVG) so green, black and white always use the brand CSS variables and every other shade is an opacity of those three.
---

# Brand colors

Three core colors, defined once in `:root` in `app/styles/global.scss`. They match betterbugs-web-v2.

| Token | Value | Role |
|---|---|---|
| `--color-brand-green` | `#00da92` | Primary accent |
| `--color-black` | `#000000` | Foundation |
| `--color-white` | `#ffffff` | Foundation |

## Rules

1. Use only these three colors. Anything else (greys, tinted surfaces, borders, muted text, glows) is one of the three at a lower opacity. Do not invent a new hex.
2. Never write `#00da92`, `#000`, `#000000`, `#fff` or `#ffffff` in components or styles. Use the variable.
3. Never write `rgba(0,218,146,x)`, `rgba(0,0,0,x)` or `rgba(255,255,255,x)`. Use `color-mix` so tints follow the token:
   - SCSS / style objects: `color-mix(in srgb, var(--color-white) 10%, transparent)`
   - Tailwind arbitrary values (spaces become underscores): `shadow-[0_0_18px_color-mix(in_srgb,var(--color-brand-green)_60%,transparent)]`
4. Tailwind is wired to the variables in `tailwind.config.ts`. Use the short names with opacity modifiers: `bg-brand` (or `bg-primary`), `text-white`, `bg-black`, `text-white/60`, `border-brand/40`, `bg-black/50`. Inside arbitrary values use `var(--color-brand-green)` etc.
5. Do not add a new hex that is just green, black or white under another name (for example `#04130d` near-black, or `#059669` / `#10b981` extra greens). Use black or green with opacity instead.

## Where styles go

1. Tailwind first. Style tool components with Tailwind classes (using the brand-token names above) and avoid adding CSS files.
2. Only when Tailwind can't express it (keyframes, complex selectors, `data-*` state styling, pseudo-element art) write SCSS, and put the file in `app/components/developmentToolsComponent/css/` as `<name>.module.scss`. Never put new component styles in `app/developmentToolsStyles.module.scss`.
3. Colors in those SCSS files follow the same token rules.

## Allowed exceptions

- Data and illustration colors that are the tool's content, not UI: credit card brand colors and card art, the random color generator output, skin tones, gold, time-of-day tints, painted-scene gradients, a color picker's swatches, and the CSS inside generated preview documents.
- Errors and destructive states use `var(--color-error)` (defined next to the three brand tokens). It is the only status color. Use `color-mix` for its tints.
- Monaco editor themes and canvas code (`paintCanvas.ts`) cannot read CSS variables. Monaco colors live in `app/libs/brandColors.ts`; for canvas keep a named constant and a comment saying which token it mirrors.

## Checklist before finishing

- Search your diff for `#00da92`, `#000`, `#fff`, `rgba(0,`, `rgba(255,255,255` and `#` hex codes. Replace every hit that is not an allowed exception.
- Check that text and background contrast still reads well (green on black, black on green, white at low opacity on black).
