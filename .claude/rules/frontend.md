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
- No animation library. The few animations in `DESIGN.md` (key press, toast, popover) are CSS, disabled under `prefers-reduced-motion`. The tape is not animated.
- Fonts are self-hosted.
- **One place maps failures to UI behavior**, and every case is handled on its own: each contract error code, and each client-side failure (network, timeout, invalid response), has its own entry, message and channel. No shared fallback branch; the mapping is exhaustive, so a new code fails the type check. Input errors render inline at the display, unexpected failures raise a toast. Components contain no try/catch for API errors.
- **No text in components.** Every visible string and accessible name goes through `t()` from the translation setup; copy lives in the translation resources and nowhere else, including words kept in constant tables (key caps such as "Enter"). Only mathematical symbols and digits may be literals. Keys are typed. A lint rule rejects string literals in JSX.
- Folders follow the project structure below. A new file goes where the structure says, not where it is convenient.
- Tests: Vitest and Testing Library, MSW mocking the API from the contract. Reducer covered exhaustively, plus the keyboard map, the error mapping and the main user flows. Query by role and accessible name.
- No router, form library or component kit. Every dependency must be justifiable in one sentence in the README.

## Project structure

```
src/
  main.tsx, App.tsx      entry point and composition root, nothing else
  setup.ts               library configuration that must run before any other module (imported first by main.tsx)
  icons.tsx              every icon, as small components
  api/
    client.ts            the only code that calls fetch
    errors/              ApiError, error codes, failureHandling
    mutations/           one hook per server interaction (useCalculate)
    schema/              contract.d.ts (generated) and the Zod response schemas
  components/
    ui/                  shared primitives with no feature knowledge (Button, IconButton, Toast)
    layout/              page-level layout (MainLayout) and the wiring between features (Workspace)
  features/
    <feature>/
      index.ts           the only file other code imports from
      <Feature>.tsx      the feature's main component (Header.tsx)
      components/        components used only by this feature
      hooks/             hooks used only by this feature
      utils/             pure logic: reducers, formatters, key maps
      consts/, types/    when the feature has more than a couple
  consts/                constants shared across folders (storage keys)
  hooks/                 hooks shared by more than one feature
  i18n/                  i18n.ts and translations/en.ts
  providers/             app-wide providers and the query client
  styles/                globals.css and tokens.css
  test/                  test setup, MSW server, cross-cutting source checks
  types/                 module augmentations (*.d.ts)
  utils/                 pure helpers shared by more than one feature
```

- **Where a thing lives is decided by who uses it.** Used by one feature: inside that feature. Used by two: lift it to `components/ui`, `hooks` or `utils`. Never lift in advance. The one exception is anything that styles a raw `button` (keys, text buttons, icon buttons): it is a primitive and always lives in `components/ui`.
- **A feature is imported only through its `index.ts`.** No imports into another feature's `components/` or `hooks/`. `components/ui` never imports from `features`.
- **Create a subfolder when it has something to hold.** A feature with one component still gets `components/`; it does not get empty `consts/` or `types/`.
- **Imports:** `@/` for anything outside the current folder or feature, relative paths inside it. No `../../`.
- **Tests sit next to the file they test** (`Button.tsx`, `Button.test.tsx`), and so do fixtures used by one group of tests. Only setup, page helpers and cross-cutting checks live in `test/`.
- **One component per file, named after it.** Hooks are `useThing.ts`. No barrel files except a feature's `index.ts`, which only re-exports.
- Features: `features/header`, `features/calculator`, `features/tape`. Features do not import each other's state: `components/layout/Workspace.tsx` creates the tape and the calculator and connects them through props and callbacks.

## Design

`docs/design/DESIGN.md` is the source of truth for the UI. Read it, and the mockups in `docs/design/reference/`, before writing UI code. Implement the design; do not redesign it. The mockups are canvas exports: take values and interaction logic from them, never their runtime tags or their in-browser float arithmetic. When the specification and a mockup disagree, the specification wins.

Responsive essentials: one column below 768 px with the keypad at the bottom and a three-line tape peek that opens a full tape sheet; two columns from 768 px; fluid in between; works from 320 px; no horizontal scrolling; touch targets at least 44 px; the keyboard shortcuts button only on devices with a fine pointer and hover.

## Reusable building blocks

Write each of these once and use it everywhere. Do not add others without a second caller.

- **API client.** One typed client built on the generated contract types is the only code that calls `fetch`. It sets headers and the timeout, validates responses with Zod, and turns every failure into one `ApiError` type. An `ApiError` always carries a code, never only a message: the contract's code for a server answer, and a client-side code (`network_error`, `timeout`, `invalid_response`) for the rest. Handling and translation keys are chosen by code.
- **Query hooks.** Components never call the client or `useMutation` directly. Each server interaction is a custom hook (`useCalculate`), so query configuration lives in one place.
- **Persisted state.** One hook reads and writes `localStorage` through a Zod schema with a fallback. The tape and the theme both use it.
- **UI primitives.** Buttons, icon buttons and keys are built from shared primitives in `components/ui`, with variants as props. A feature never restyles a raw `button`.
- **Feature boundary.** A feature exposes what others may use through its `index.ts`. No imports into another feature's internals.

## Conventions

- Components are named exports in files named after them. One component per file unless a helper is used only there.
- No `any` and no non-null assertions. Narrow unknown data with Zod at the boundary, then trust the types inside.
- State stays as local as it can. Derive values during render instead of mirroring them in state or effects.
- Effects are for synchronizing with something outside React (storage, the document, timers), not for reacting to state.
- Tests query by role and accessible name and interact through `user-event`. A test that needs a test id is a sign the markup is not accessible.
- Formatting is Prettier's (no semicolons, single quotes); do not hand-format.
