# Design

> Status: Approved  
> Last reviewed: 2026-12-17  
> Depends on: docs/05_api-and-pages.md, docs/06_content-copy.md  
> Read this when: Building or changing anything visible in the app

## Direction

**Academic Ledger.** The interface takes its cues from a well-set results sheet. Warm paper, fine horizontal rules, and aligned figures make grades and rankings easy to compare. The dashboard's focal point is the student's Current GPA and cohort rank, and the signature detail is the narrow burgundy rule and **You** label on their own row.

Use the approved copy. Give each screen a clear heading and let the grade form, ranking table, or admin controls occupy the main space. The product name is a text wordmark in Instrument Sans. [Unslop by Damir Sokolovsky](https://heydamir.design/unslop)

## Tokens

### Colour

| Token | Hex | Use |
|---|---|---|
| `canvas` | `#F7F6F3` | Page background |
| `surface` | `#FFFFFF` | Forms, ranking tables, and dialogs |
| `surface-muted` | `#EFEEEA` | Table heads, neutral selected controls, and inactive surfaces |
| `rule` | `#DAD7D0` | Editorial dividers and row separators |
| `control-border` | `#8A847E` | Borders that identify active inputs and outlined controls |
| `text` | `#262321` | Headings and primary text |
| `text-secondary` | `#514B47` | Labels and secondary text |
| `text-muted` | `#625B56` | Supporting copy and metadata |
| `accent` | `#7B2941` | Primary actions, links, selection indicators, and focus outlines |
| `accent-hover` | `#652035` | Hover fill for primary actions |
| `accent-pressed` | `#54192B` | Pressed fill for primary actions |
| `viewer-surface` | `#F7EAF0` | Background of the viewer's own rank row |
| `success` / `success-surface` | `#24543F` / `#E8F3EC` | Success and Published |
| `warning` / `warning-surface` | `#70450A` / `#F8F0DD` | Closed and Pending |
| `danger` / `danger-surface` | `#8C2624` / `#FDEEEB` | Inline errors and irreversible action confirmation |
| `info` / `info-surface` | `#234E73` / `#EAF2FA` | Open and Live estimates |

Use burgundy as the interface accent. Stream colours belong to the stream label, with a small swatch next to the text. Keep the row background neutral except for the viewer's row.

| Stream | Label and swatch | Label background | Text contrast |
|---|---|---|---:|
| DSE | `#145953` | `#E7F4EF` | 7.19:1 |
| Cyber Security | `#333F79` | `#EEF0FC` | 8.70:1 |
| ICE | `#7C4A1F` | `#F9EEE3` | 6.43:1 |
| Main | `#47515E` | `#EDF0F3` | 7.04:1 |

The muted text reaches at least 5.71:1 on its specified surfaces. White on the primary button reaches 9.39:1. Semantic label pairs reach 7.27:1 or more. The control border reaches 3.16:1 or more across the specified neutral and viewer surfaces. Reserve the lighter `rule` token for separators whose meaning is already clear from layout or labels. [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

### Typography

Use Instrument Sans with `system-ui`, `Arial`, and `sans-serif` fallbacks. Use fixed rem sizes with responsive steps. Use tabular lining figures for GPAs, ranks, and index numbers. Check numeral alignment in the rendered font and use `ui-monospace, monospace` for those values if needed. Right-align GPAs and ranks within their columns. Keep reading text to about 65 characters per line. [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans)

| Role | Size / line height | Weight |
|---|---|---:|
| Current GPA display | 2.75rem / 3rem desktop, 2.25rem / 2.5rem mobile | 600 |
| Page heading | 2rem / 2.5rem desktop, 1.75rem / 2.25rem mobile | 600 |
| Section heading | 1.25rem / 1.75rem | 600 |
| Body, inputs, and buttons | 1rem / 1.5rem | 400 body, 500 controls |
| Table data and field labels | 0.875rem / 1.25rem | 400 values, 500 labels |
| Table headers, status labels, and metadata | 0.8125rem / 1.25rem | 500 labels, 400 metadata |

### Spacing, shape, and motion

| Token | Values | Use |
|---|---|---|
| Spacing | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64px | Use the same spacing for repeated controls and grade rows. |
| Radius | 6px badge, 8px control, 12px panel, 16px dialog | Keep tables visually flat with a ruled perimeter. |
| Elevation | `0 16px 48px #26232126` | Reserve for dialogs above the page. Use borders and spacing on the main surface. |
| Motion | 120ms control feedback, 160ms dialog and menu transitions | Use `cubic-bezier(0.2, 0.65, 0.3, 1)`. Restrict transitions to colour, opacity, and a short transform on overlays. |
| Focus | 2px `accent` outline with 2px surface-coloured offset | Keep focus visible on filled and outlined controls. |

## Layout

- Use a 1280px maximum content width, with equal inline gutters of 32px from 1024px, 24px from 768px, and 16px below 768px. Use a single column below 768px. Keep the content height driven by its contents.
- Use a shared top navigation for authenticated pages. Keep the wordmark and role-appropriate links aligned to the content grid. On mobile, put overflow links in a labelled, keyboard-operable menu. Mark the current page with an underline and `aria-current`.
- Give the sign-in form a maximum width of 420px and keep its labels left aligned. On wider registration screens, use a narrow information column and a wider form column. At narrow widths, place the form in its natural reading order, with the grade select below long module names when space is limited.
- At desktop widths, use an eight-column main area and a four-column companion area on the dashboard. Lead with the Current GPA, then show the semester results and grades. Place stream choice and placement beside the detailed results. Show the three specialist selection GPAs and their calculation notes in a labelled panel above the grade list. On mobile, put GPA and placement before the detailed grades and keep the stream choice in the same region as its estimate.
- Give the cohort and stream rank lists the full content width. Use four linked stream tabs above the ranking list. Keep the student count visible in each tab. Highlight the current stream with the accent rule and use two rows on narrow screens. Keep the criterion control beside the heading where space allows, then above the list on mobile. Below 768px, use compact labelled list rows with rank and GPA aligned. Stack enabled identifiers and placement in the student area. On specialist stream lists, preserve both labelled GPAs in each mobile row. Let long names and module titles wrap.
- Group Admin into visibility, submission and publication, and access sections. Give each action a clear position next to its related settings or status. Separate groups with spacing and fine rules.

## Components

| Component | Design and interaction |
|---|---|
| Buttons and links | Primary is white on burgundy, secondary is outlined, and navigation links use text. Give controls at least 44px target height. Use hover and pressed tokens, a visible focus outline, and a stable label area during submission. Use the danger pair for the close-submissions confirmation action. |
| Inputs and selects | Labels above inputs and helper or error text below. Use a visible border and a 44px minimum control height. Use native grade selects grouped under semester headings. Show Awaiting result and Medical absence as selectable options with visible help, distinct from the initial prompt. A field error uses the danger border and linked message. Read-only values use aligned text. |
| Criterion switcher | Use a labelled single-select control for the four cohort metrics. Use two labelled radio options styled as a segmented control for specialist lists, with an `accent` selection marker. Preserve keyboard navigation and expose the selected criterion programmatically. Main displays its fixed criterion as text. |
| Rank tables and mobile rows | Use semantic tables on wider screens and semantic lists with explicit field labels on narrow screens. Use a muted header, fine horizontal rules, 48px minimum desktop row height, and 12px cell padding. Keep rows non-interactive unless they contain an actual control. Pair the active metric with the current rank. Show the viewer row using `viewer-surface`, an inset 2px burgundy rule, and **You**. |
| Status and placement labels | Compact text labels at 0.8125rem. Use semantic fill for status and a separate stream label for stream identity. Show the reason beside or below a Pending label so the student can understand the result. |
| Result panels | Use a plain shared surface with a fine perimeter when grouping related results. In the GPA summary, use one large figure, its cohort rank, and the aligned semester values from the same dataset. Show available provisional figures in a labelled section below the complete metrics, using the same row alignment. |
| Dialogs | Use a labelled modal for closing, reopening, or publication confirmation. Show the readiness counts in the Close confirmation and keep the preview next to the Publish control. Make Cancel easy to reach, keep focus inside while open, and return focus to the trigger on dismissal. Restore focus to the new status or next action if the trigger disappears after success. |
| Feedback | Place form errors and completion messages beside the relevant form. Use a polite live region for success and status updates. Use an alert for blocking errors. Keep retry and next actions near the relevant message. |
| Icons | Use one 16px outline set at a consistent stroke. Use icons to clarify specific controls, with visible text or an accessible name. |

| Status | Colour treatment |
|---|---|
| Setup | `text-secondary` on `surface-muted` |
| Open, Live estimates | `info` on `info-surface` |
| Closed, Pending | `warning` on `warning-surface` |
| Published | `success` on `success-surface` |
| Unavailable GPA or rank | `text-muted` with the approved **Unavailable** label |

## Loading, empty, error, and disabled states

- Match loading skeletons to their form or list dimensions and provide a text loading status. Keep placeholders static and decorative to assistive technology.
- Show a short inline message for an empty ranking or a stream awaiting publication. Use the approved text and an existing navigation action when one is relevant.
- Preserve valid form values after validation errors and focus the first invalid field or the error summary. Keep field errors next to their controls. When submissions close, present read-only grades and preference beside the status message.
- During a criterion change, keep the switcher in place and announce when the matching ranks are available. Render the GPA, order, and rank as one updated result.

## Accessibility and verification

- Use visible labels, semantic form groups, a skip link, and a logical focus order. Link errors to their associated fields. Keep stream names, states, and **You** legible independently of colour.
- Use 44px minimum touch targets and preserve visible focus when a menu, dialog, or sticky header is present. Honour `prefers-reduced-motion` with immediate state changes and static loading placeholders.
- Verify layout at 320, 390, 768, 1024, and 1440px. Check keyboard access, long student names and module titles, hidden identifiers, both ranking criteria, Pending placements, and text zoom. At 320 CSS pixels keep the grades and rank lists readable through vertical reflow. [WCAG reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)

## Visual restraint

Use the approved copy, solid surfaces, and real authorised result data. Keep background decoration out of forms and rank views. Use colour, rules, and type to distinguish the actual tasks and states. Preserve the same spacing, control shapes, and focus behaviour across student and admin pages.
