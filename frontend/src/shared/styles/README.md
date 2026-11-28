# Styles

One styling system: **Ant Design** components and tokens, plus a small amount of plain CSS.

- `global.css`: base typography, the app shell (sidebar, content card, top bar), login page,
  compact task table. Class names are prefixed by area (`app-`, `sidebar-`, `login-`, `task-table`).
- `theme.ts`: color constants (e.g. `brandColors.status.*` used for the Excel-style row
  highlights) for inline styles.

Guidelines:

1. Prefer AntD props (`size`, `variant`, `styles`, `Space`, `Row/Col`, `Flex`) over custom CSS.
2. One-off layout tweaks: inline `style={{ ... }}`.
3. Anything reused or needing media queries / child selectors: a class in `global.css`.
4. No styled-components or Tailwind (removed in Phase 4 to keep a single system).
