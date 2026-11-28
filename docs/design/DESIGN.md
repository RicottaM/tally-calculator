# Tally: design specification

Tally is a calculator whose results print onto a paper tape, like a desktop printing calculator. The tape is the one memorable idea; everything else stays quiet. This file is the source of truth for the UI. The files in `reference/` are the approved mockups it was extracted from.

## How to use the reference files

`reference/*.dc.html` are exports from a design canvas. They do not run standalone (they depend on a canvas runtime, `support.js`). Read them as source: the inline `style="…"` attributes hold the exact approved values, and the script at the bottom of `desktop-light.dc.html` holds the approved interaction logic (input state machine, keyboard map, history browsing).

- `desktop-light.dc.html`: desktop layout, light theme, full interaction logic.
- `mobile-dark.dc.html`: phone layout, dark theme.
- `states.dc.html`: empty tape, calculating, invalid operation, service unreachable.

Do not copy the canvas runtime, the `<x-dc>` / `<sc-if>` / `<sc-for>` tags, or the prototype's local arithmetic. The prototype calculates in the browser with floats only to demonstrate interaction. In the product every calculation goes through the API.

When this file and a mockup disagree, this file wins.

## Principles

1. One idea. The tape carries the identity. No gradients, no decorative cards, no extra color.
2. One accent. Blue appears only on the equals key and on the active result of the tape.
3. Nothing moves that should not. The display has a fixed height and a fixed font size, so the keypad never shifts.
4. Quiet by default. No permanent status indicators and no helper text. Help is one click away, errors appear only when they happen.
5. Keyboard first on desktop, thumb first on mobile.

## Tokens

Implement as CSS custom properties on `:root`, switched with a `data-theme` attribute, and mapped into the Tailwind theme. Components never use raw hex values.

### Color

| Token | Light | Dark | Used for |
|---|---|---|---|
| `bg` | `#ECEEEA` | `#101312` | page background |
| `text` | `#15181A` | `#F1F3EF` | primary text, display |
| `text-muted` | `#5B625C` | `#A3ABA4` | expression line, footer buttons |
| `border` | `#CDD2CA` | `#3A413D` | function key border, popover border |
| `rule` | `#C4C9C1` | `#3A413D` | line under the display |
| `key-digit-bg` | `#FFFFFF` | `#1C201E` | digit keys, `±`, `.` |
| `key-digit-border` | `#D5D9D2` | `#2A302D` | |
| `key-fn-bg` | `#DDE1DA` | `#2A302D` | `AC`, backspace, `√x`, `xʸ`, `%` |
| `key-op-bg` | `#15181A` | `#F1F3EF` | `÷ × − +` |
| `key-op-text` | `#FFFFFF` | `#101312` | |
| `accent` | `#2B3FE0` | `#8E9BFF` | equals key, focus ring |
| `accent-text` | `#FFFFFF` | `#0B0E1F` | text on the equals key |
| `paper` | `#FFFFFF` | `#E9E6DC` | tape |
| `paper-text` | `#15181A` | `#15181A` | tape text (the paper stays light in dark theme) |
| `paper-muted` | `#666C66` | `#5A5F58` | line index, struck-through expression |
| `paper-divider` | `#D5D9D2` | `#C2BFB3` | dashed line between tape rows |
| `paper-accent` | `#2B3FE0` | `#2B3FE0` | active result on the tape |
| `paper-hover` | `#F1F3EF` | `#DEDBD0` | tape row hover |
| `slot` | `#15181A` | `#3A413D` | the bar the tape feeds out of |
| `error` | `#B93A0B` | `#FF9B73` | inline error text, error rule |
| `error-on-paper` | `#B93A0B` | `#B93A0B` | error text on the tape |
| `toast-bg` | `#15181A` | `#F1F3EF` | toast |
| `toast-text` | `#FFFFFF` | `#101312` | |
| `logo-accent` | `#8E9BFF` | `#2B3FE0` | display line of the logo glyph |

Values marked in the mockups cover light desktop and dark mobile. `error` (dark), `paper-hover` (dark) and the dark toast pair are not in a mockup and were derived. Their contrast is verified by a test that computes the ratio of every text and background pair in both themes; the lowest is `error-on-paper` on `paper` in the dark theme at 4.58:1.

All text must meet WCAG AA: 4.5:1, or 3:1 at 24 px and above. Check every pair when changing a token.

### Typography

Two families, self-hosted (no requests to a font CDN):

- **IBM Plex Mono** (400, 500, 600): every number, every key, the wordmark, `kbd` labels.
- **IBM Plex Sans** (400, 500, 600): messages, buttons with words, toast.

| Element | Font |
|---|---|
| Display value | Mono 500, 44/52 px desktop, 40/48 px mobile, letter-spacing −0.02em, tabular numerals |
| Expression line | Mono 400, 15 px |
| Inline error message | Sans 500, 15 px |
| Digit keys | Mono 500, 22 px |
| Operator keys | Mono 500, 24 px |
| Function keys | Mono 500, 17 px (`%` 19 px, `±` 20 px) |
| Equals key | Mono 500, 26 px |
| Tape row | Mono 400, 15 px; result 600 |
| Tape line index | Mono 400, 12 px |
| Tape error text | Mono 500, 13 px |
| Footer buttons | Sans 500, 14 px |
| Shortcut list | Sans 400, 13 px; `kbd` Mono 500, 12 px |
| Wordmark | Mono 600, 18 px, letter-spacing −0.01em |

### Shape and spacing

- Key radius 14 px. Popover radius 14 px. Toast radius 12 px. Footer button radius 10 px. `kbd` radius 5 px.
- Key height 60 px desktop, 56 px mobile. Key gap 10 px desktop, 8 px mobile.
- Every interactive target is at least 44 × 44 px.
- Focus ring: 3 px solid `accent`, 2 px offset, on `:focus-visible` only. On the toast the ring is `toast-text`, because `accent` does not reach 3:1 against `toast-bg`.
- Tape shadow: `drop-shadow(0 6px 14px rgba(21,24,26,0.10))` applied to the paper including its torn edge.
- Popover shadow: `0 12px 32px rgba(21,24,26,0.18)`, as the token `shadow-popover`.

## Layout

### Desktop (two columns)

- Page padding 28 px top, 40 px sides, 48 px bottom. Content container max-width 920 px, centered.
- Header: logo and wordmark on the left, theme toggle (44 px round icon button) on the right. Nothing else.
- Main: tape column on the left, calculator column on the right. Each max-width 400 px, 72 px apart, top-aligned.
- Tape column: a 539 px tall area with the paper anchored to its bottom, then the slot, then the "Clear tape" button.
- Calculator column: display, keypad, then the "Keyboard shortcuts" button.
- "Clear tape" and "Keyboard shortcuts" share one style and sit on the same baseline under their columns.

### Mobile (one column)

Top to bottom: header, tape peek, display, keypad. The keypad sits at the bottom, in thumb reach.

- Page padding 12 px top, 16 px sides, 20 px bottom. Sections 14 px apart.
- Tape peek fills the space between header and display and shows the last three lines. Above it, right-aligned, a button "All N lines" opens the full tape in a bottom sheet. The sheet contains the scrollable tape and "Clear tape".
- No "Keyboard shortcuts" button.

### Responsive rules

- Breakpoint: below 768 px the layout is one column (mobile); from 768 px it is two columns.
- The layout is fluid between breakpoints: columns shrink before they wrap, nothing has a fixed pixel width, and the page never scrolls sideways.
- On mobile the app fills the viewport height (use `dvh`, not `vh`) and does not scroll; only the tape scrolls. Respect safe-area insets.
- The "Keyboard shortcuts" button is shown only on devices with a fine pointer and hover (`@media (hover: hover) and (pointer: fine)`), not by width.
- Short viewports (landscape phones): reduce the tape peek first, then key height down to a minimum of 44 px.
- Supported range: 320 px wide and up.

## Components

### Logo

A dark filled circle with a small calculator glyph (white outline, blue display line, six white dots), inside a dashed ring that echoes a receipt perforation. 40 px. Colors invert in dark theme. Exact SVG is in the mockups. Next to it the wordmark "Tally". The name is a working title.

### Tape

- Paper strip with a torn zigzag top edge (10 px teeth) feeding out of a slot (14 px tall bar, fully rounded) below it. The paper is inset 12 px from the slot's ends.
- Newest line at the bottom, nearest the slot. The tape grows upward.
- Row, successful: line index (`#01`, zero-padded), expression (ellipsis if too long), result right-aligned in weight 600. Rows are separated by a 1 px dashed divider. Minimum row height 48 px desktop, 44 px mobile.
- Row, failed: same index, expression struck through in `paper-muted`, error message in `error-on-paper`. Not clickable.
- The active result is colored `paper-accent`. Active means the newest successful line, or the line currently selected with the arrow keys.
- Every successful row is a button: activating it puts its result into the display. Accessible name "Reuse result 32.4975".
- When the tape is taller than its area it scrolls inside the area, with a thin scrollbar. It scrolls to the newest line after every calculation, and scrolls the selected line into view while browsing with the arrow keys.
- Empty: a short stub of blank paper (about 64 px) coming out of the slot. No text.

### Display

- Right-aligned. Top line: the pending expression (`20 −`, or `129.99 ÷ 4 =` after a result) in `text-muted`. Below: the current value.
- Fixed height and a single font size. The value never causes layout shift. The input is capped at 12 digits so it always fits; a longer result is cut to 12 digits on screen, by dropping decimal places, while the full value is kept for the tape and for reuse. An ellipsis is added only where the cut would mislead: when every digit left is a zero (`0.00000000000…`), and when a result with more than 12 whole digits loses its decimals.
- Below about 380 px wide the value scales with the viewport (down to 32 px) so twelve digits with a sign and a point still fit. It depends on the width only, never on the content.
- The value is an `aria-live="polite"` region.
- The expression line has a fixed height and is cut with an ellipsis if it is too long. An error message too long for one line grows upward, so the keypad never moves.
- A 1 px rule closes the display at the bottom.
- The minus sign is the typographic `−`, never a hyphen.

### Keypad

Four columns, six rows:

| | | | |
|---|---|---|---|
| `AC` | backspace | `√x` | `xʸ` |
| `7` | `8` | `9` | `÷` |
| `4` | `5` | `6` | `×` |
| `1` | `2` | `3` | `−` |
| `±` | `0` | `.` | `+` |
| `%` | `=` (spans three columns) | | |

Four key styles: digit, function, operator, equals (see tokens). Icon and symbol keys carry an `aria-label` ("Clear", "Delete last digit", "Square root", "Power", "Divide", "Multiply", "Subtract", "Add", "Change sign", "Decimal point", "Percent", "Equals"). Pressed keys scale to 0.97.

### Footer buttons

"Clear tape" (scissors icon) and "Keyboard shortcuts" (keyboard icon). Text button, 44 px tall, icon 20 px and label in `text-muted`, no border or background.

### Keyboard shortcuts popover

- Opens from the "Keyboard shortcuts" button as a popover anchored above the button, over the lower part of the keypad. It does not push or resize anything.
- Two-column list of twelve entries, in this order: `0–9` digits, `.` `,` decimal point, `+` add, `-` subtract, `*` multiply, `/` divide, `^` power, `%` percent, `Enter` equals, `Backspace` delete digit, `Esc` clear all, `↑ ↓` browse results.
- Closes on Escape, on click outside, and on the button again. Focus returns to the button. While it is open, Escape closes it instead of clearing the calculator.
- Use an accessible popover primitive (focus management, `aria-expanded`, labelled dialog).

### Toast

Bottom of the viewport, centered on mobile, bottom-right on desktop. Message on the left, one action button on the right, 44 px tall: "Retry" or "Reload", as listed under Errors. `role="status"`. Stays until dismissed (swipe, or Escape while it has focus) or until a calculation succeeds again; never stacks more than one message of the same kind. At most 400 px wide.

## Behavior

### Input model

- The frontend owns the input state machine only: the digits being typed, the pending operator, sign toggle, backspace. It performs no arithmetic.
- Pressing an operator while one is pending evaluates the pending pair first, then continues with the result (chaining).
- `√x` and `%` are unary and act on the current value immediately. `%` divides by 100, so `200 × 10 %` then `=` gives 20.
- After a result, typing a digit starts a new number; pressing an operator continues from the result.
- `AC` and Escape clear the current input and the pending operator. They never clear the tape.
- "Clear tape" removes all lines and restarts numbering.
- The tape survives a page reload.

### Keyboard

Works anywhere on the page without clicking first, except while typing in a field or when the popover handles the key.

| Key | Action |
|---|---|
| `0`–`9` | digit |
| `.` or `,` | decimal point |
| `+` `-` `*` `/` | add, subtract, multiply, divide (`x` also multiplies) |
| `^` | power |
| `%` | percent |
| `Enter` or `=` | equals |
| `Backspace` | delete last digit |
| `Escape` | clear all (or close the popover if open) |
| `↑` / `↓` | browse previous results; `↓` past the newest restores what was being typed |

Keys with Ctrl, Cmd or Alt held are ignored so browser shortcuts keep working. Tab order follows the visual order. Enter means equals, also while a key of the keypad has focus; on any other focused button (theme toggle, "Keyboard shortcuts", "Retry") Enter activates that button.

### Errors

Two channels, chosen by the kind of failure, in one place in the code. Every case has its own entry and its own message; there is no generic fallback.

- **Inline, for errors caused by the input.** The message replaces the expression line in `error`, with an icon, and the rule under the display turns 2 px `error`. The input stays editable. The tape gets a struck-through line. `role="alert"`.
- **Toast, for unexpected failures.** The input and tape are untouched. Where trying again can help, the toast has a "Retry" button that repeats the same request. Where it cannot (the page itself sent something the service does not accept), the message asks for a reload and the button is "Reload".

| Case | Channel | Action | Message |
|---|---|---|---|
| Division by zero | inline | | Can't divide by zero |
| Square root of a negative number | inline | | Can't take the root of a negative number |
| Invalid exponent | inline | | Exponent must be a whole number, −1000 to 1000 |
| Result out of range | inline | | Result is out of range |
| Invalid operand | inline | | That number can't be used |
| Network failure | toast | Retry | Can't reach the calculation service |
| Timeout | toast | Retry | The calculation service is taking too long |
| Server error | toast | Retry | The calculation service ran into a problem |
| Unexpected response | toast | Retry | The calculation service sent an unexpected answer |
| Malformed request | toast | Reload | The request was not understood. Reload the page |
| Wrong request format | toast | Reload | The request was sent in the wrong format. Reload the page |
| Request too large | toast | Reload | The request was too large. Reload the page |
| Unknown operation | toast | Reload | This operation is not available. Reload the page |
| Method not allowed | toast | Reload | This operation is not allowed. Reload the page |

Error messages are short, plain, and never blame.

If rendering itself fails, the page shows a plain fallback, "Something went wrong", with a "Reload" button instead of a blank screen.

### Calculating

Responses are normally instant. A spinner replaces the `=` label ("Calculating") only if the response takes longer than 150 ms, so fast answers never flicker. Keys are locked while a request is in flight.

### Theme

Light and dark. First visit follows `prefers-color-scheme`; the toggle overrides it and the choice is remembered. The toggle's accessible name states the action ("Switch to dark theme").

### Motion

Sparse and functional. All of it is disabled under `prefers-reduced-motion`.

- A new tape line feeds up out of the slot (about 200 ms, ease-out).
- "Clear tape": the paper is cut at the slot and drops away, then the blank stub feeds out.
- Key press: scale to 0.97 for 80 ms.
- Popover and toast: short fade and 4 px slide.

## Accessibility checklist

- Real `button` elements everywhere; no click handlers on `div` or `span`.
- Visible focus ring on every interactive element.
- Result changes announced politely; input errors announced assertively.
- Decorative SVGs are `aria-hidden`; icon-only buttons have labels.
- Contrast AA for every text and background pair in both themes.
- Usable at 200% zoom and at 320 px width.
- Fully operable with the keyboard alone and with a screen reader.

## Copy

Interface language: English. Sentence case. No exclamation marks, no helper text, no empty-state message.
