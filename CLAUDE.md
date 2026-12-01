# Dev-tools

- Brand colors: use only `var(--color-brand-green)`, `var(--color-black)` and `var(--color-white)` (defined in `app/styles/global.scss`). Every other shade is one of these at a lower opacity (`color-mix(...)` in SCSS, `text-white/10` or `bg-brand/40` in Tailwind). Never hardcode `#00da92`, `#000` or `#fff`, or their `rgba()` tints. Full rules and examples are in `.claude/skills/brand-colors/SKILL.md`. Read it before any UI work.
