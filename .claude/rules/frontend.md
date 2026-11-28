---
paths:
  - "frontend/**/*"
---

# Frontend (React + TypeScript)

- Vite, React, TypeScript in strict mode.
- Tailwind CSS with the tokens from `DESIGN.md` as CSS custom properties mapped into the theme. **No raw hex values in components.**
- TanStack Query for the calculation (a mutation). No automatic retries on 4xx.
- Zod validates API responses and data read from `localStorage`.
- Calculator state is a pure reducer, tested without rendering. No global state library.
- Accessible primitives (Radix UI or equivalent) for the popover, the mobile sheet and the toast.
- Motion for the animations in `DESIGN.md`, all disabled under `prefers-reduced-motion`.
- Fonts are self-hosted.
- **One place maps API error codes to UI behavior**: input errors render inline at the display, unexpected failures raise a toast with Retry. Components contain no try/catch for API errors.
- Feature-based folders: the calculator feature (reducer, hooks, components), an API layer (generated types, client, error mapping), shared UI primitives.
- Tests: Vitest and Testing Library, MSW mocking the API from the contract. Reducer covered exhaustively, plus the keyboard map, the error mapping and the main user flows. Query by role and accessible name.
- No router, form library or component kit. Every dependency must be justifiable in one sentence in the README.

## Design

`docs/design/DESIGN.md` is the source of truth for the UI. Read it, and the mockups in `docs/design/reference/`, before writing UI code. Implement the design; do not redesign it. The mockups are canvas exports: take values and interaction logic from them, never their runtime tags or their in-browser float arithmetic. When the specification and a mockup disagree, the specification wins.

Responsive essentials: one column below 768 px with the keypad at the bottom and a three-line tape peek that opens a full tape sheet; two columns from 768 px; fluid in between; works from 320 px; no horizontal scrolling; touch targets at least 44 px; the keyboard shortcuts button only on devices with a fine pointer and hover.

## Conventions

- Components are named exports in files named after them. One component per file unless a helper is used only there.
- No `any` and no non-null assertions. Narrow unknown data with Zod at the boundary, then trust the types inside.
- State stays as local as it can. Derive values during render instead of mirroring them in state or effects.
- Effects are for synchronizing with something outside React (storage, the document, timers), not for reacting to state.
- Tests query by role and accessible name and interact through `user-event`. A test that needs a test id is a sign the markup is not accessible.
- Formatting is Prettier's (no semicolons, single quotes); do not hand-format.
