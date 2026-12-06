# DrillTracker — Bug Report, Code Review & UI Upgrade Suggestions

**Date:** November 28, 2026  
**Scope:** `index.html`, `app.js`, `insights.js`, `tour.js`, `styles.css`, `history.html`, `history.js`, `history.css`, `theme-init.js`, and `rigs.js`

---

## Status (December 6, 2026)

Every bug and cleanup below is fixed and live. Nine of the twelve UI suggestions in section 3 are done; the remaining three were intentionally skipped. The original report follows unchanged under this status section.

### Bugs

| Item | Status |
|---|---|
| B1 — backlog and rig-years double-count shared months | Fixed in #71. The report undercounted it: 29 future overlaps, worth about $171M of the $9.3B disclosed backlog (now $9.1B). Firm rig-years went 245.7 → 242.5. Follow-up #75 tightened the vague dates behind the biggest overlaps (Atlantic Zonda, COSLPioneer, Deepsea Bergen). Noble Interceptor and Deepsea Yantai stay at quarter precision because their sources give only quarters. |
| B2 — Insights charts don't resize | Fixed in #73. A width-only `ResizeObserver`; Table/Chart choices survive redraws and filter changes. |
| B3 — driller chips drop focus | Fixed in #72. |
| B4 — sticky `.is-open` highlight | Fixed in #72. Only the phone timeline was visibly affected; list rows have no `.is-open` style. |
| B5 — double pan when focusing a rig | Fixed in #74. Worse than reported: clustered rigs moved three times. Now it is one glide straight to the rig beside the panel, and rigs that stay clustered at full zoom fan out in place. |
| B6 — tour crash on resize | Fixed in #72. |
| B7 — unvalidated `#sort=` | Fixed in #72. |
| B8 — History hash and company clicks | Fixed in #72. The Back/Forward part of the report was wrong: `writeHash` uses `replaceState`, so the page adds no history entries. The new `hashchange` listener covers edited or pasted links. Company clicks now switch the company's driller on, and close the panel on phones. |

### Code quality (section 2)

All done in #72, except one item left on purpose: deduplicating the theme and colour code between `app.js` and `history.js` is a refactor with little payoff for two pages. The visible changes were the text-selection colour (now CSI Yellow) and nothing else; the tile weight 650 → 700 matches what browsers already drew.

### UI and UX suggestions (section 3)

Done:
- **#3:** the map already had a fit button, so ticking a region or country now fits the map to its rigs instead of adding another one.
- **#5:** the Detail Panel shows "Disclosed backlog" for rigs that have one.
- **#8:** "Show earlier contracts" is a show/hide toggle, and hovering or tapping segments on the mini contract timeline previews the contract and cross-highlights its row in the contracts table below.
- **#11:** History's empty state has a "Clear search and filters" button (the rig map's wording), and `/` jumps to its search.
- **#2:** an **Availability** filter section heads the sidebar (open now, free within 9 months, booked 9+ months, in the map's colours), so the list and Insights can show the rigs the map highlights. This was option A of three mockups; the Coming Free tile shortcut and map key toggles were not built.
- **#4:** the Changes dialog has a **Filter to changed rigs** button (`#changed=1`, removable chip in the sidebar).
- **#6:** Previous / Next stepping (plus `[` / `]` shortcuts) now works in Map and Insights views as well as List, gliding the map to each rig.
- **#9:** Insights' **Contractor runway** rows filter by contractor, **Who the work is for** bars filter by exact customer, and **Day rates by start date** points open rig details (with keyboard stepping and a current-median reference line).
- **#12:** History's horizontal timeline shows subtle edge fades plus `← Earlier` / `Today →` jump pills in the sticky axis bar when scrolled off either edge.

Skipped:
- **#1:** clickable map key rows would be a second set of filters beside the sidebar.
- **#7:** the address bar already holds the `#rig=` link.
- **#10:** the List view already sorts, and #10 would grow Insights beyond its job.

---

## 1. Bugs & Logic Issues

### B1. Disclosed backlog and rig-years double-count shared boundary months (High)
- **Where:** `app.js` (lines 171–176), `insights.js` (lines 105–109)
- **Cause:** `parseFlexDate("Nov 2026")` returns `2026-11-01` while `parseFlexDate("Nov 2026", true)` returns `2026-11-30`. Whenever two consecutive firm contracts share a transition month (e.g., `end: "Nov 2026"` followed by `start: "Nov 2026"`, common on rate steps and handoffs), both contracts cover that ~30-day window and both are summed independently.
- **Impact:** There are currently **16 firm-to-firm same-month transitions** in `rigs.js` (including *Deepwater Atlas*, *Petrobras 10000*, *Transocean Norge*, *Transocean Spitsbergen*, *Transocean Enabler*, *Transocean Encourage*, *Transocean Equinox*, *West Polaris*, and *Noble Developer*). Future and partial boundary overlaps inflate Disclosed Backlog by roughly **$150M+** and slightly overstate `rigYears` / `customerExposure` in Insights.
- **Suggested fix:** Track a running high-water mark (`coveredUntil`) across sorted firm/awarded contracts per rig and clamp each contract's `from` to at least `coveredUntil` (or split shared boundary months at the midpoint).

### B2. Insights SVG charts do not resize when toggling the sidebar or opening the Detail Panel (High)
- **Where:** `app.js` (lines 340–346, 1921–1929), `styles.css` (lines 1151–1154), `insights.js` (lines 297, 663–724)
- **Cause:** On desktop (`>= 1200px`), opening the detail panel shrinks `.insights-view` via `margin-right: 400px`, and toggling the filter sidebar changes width by `280px`. Neither triggers `window.resize`, so fixed-pixel-width `<svg width="W">` charts overflow their cards or stay too narrow. Conversely, `window.resize` unconditionally calls `renderInsights()` even when only `innerHeight` changes (e.g., mobile browser chrome collapsing on scroll), destroying and rebuilding all 7 charts and wiping every card's `Table` / `Chart` toggle state.
- **Suggested fix:** Use a `ResizeObserver` on `#insightsScroll` keyed strictly on `clientWidth` changes (debounced), and store open `Table` card IDs in a `Set` so toggling filters or resizing preserves the user's chosen view.

### B3. Keyboard focus is dropped whenever a driller chip is toggled on the History page (Medium)
- **Where:** `history.js` (lines 818–838, 1461–1463)
- **Cause:** `update()` calls `renderFamilyChips()`, which clears `#hxFamilies` (`box.textContent = ''`) and creates brand-new `<button>` elements on every filter/search/chip change. Keyboard users toggling a chip with Enter or Space immediately lose focus back to `<body>`.
- **Suggested fix:** Create the family chip buttons once during `init()`, and update only `aria-pressed` inside `update()`.

### B4. Sticky `.is-open` highlight never clears on History phone and list views (Medium)
- **Where:** `history.js` (lines 1408–1418)
- **Cause:** `openPanel()` adds `.is-open` to `[data-ev="..."]` (matching `.hx-ev`, `.hx-vt-btn`, and `.hx-row`), but both `openPanel()` and `closePanel()` only remove `.is-open` from `.hx-ev.is-open`. On mobile vertical timeline and List view, every tapped event remains highlighted indefinitely.
- **Suggested fix:** Replace `.hx-ev.is-open` with `[data-ev].is-open` in both `openPanel()` and `closePanel()`.

### B5. Double-pan jump when focusing a rig on the map (Medium)
- **Where:** `app.js` (lines 1668–1678, 1904–1916)
- **Cause:** `focusRig()` flies the rig to the center of the full map viewport, then `moveend` calls `openDetail()` → `revealBesidePanel()`, which detects the newly opened `400px` detail panel and immediately triggers a second `map.setView()` pan.
- **Suggested fix:** On desktop viewports where the detail panel sits beside the map, offset the `focusRig()` target center by `panelW / 2` up front so the map glides once straight to its final resting position.

### B6. Tour resize handler can throw if visible step count shrinks (Low)
- **Where:** `tour.js` (lines 218–221)
- **Cause:** On `window.resize`, `placeTour(tourSteps()[tourStep])` does not clamp `tourStep` against the updated `tourSteps().length`. Crossing a breakpoint that hides a target (e.g., resizing down to phone width) can make `tourSteps()[tourStep]` `undefined` and throw a `TypeError`.
- **Suggested fix:** Clamp `tourStep = Math.min(tourStep, steps.length - 1)` before calling `placeTour()`.

### B7. Unvalidated `#sort=` hash parameter blanks the mobile sort dropdown (Low)
- **Where:** `app.js` (lines 1290–1292, 1850–1852)
- **Cause:** `readHash()` accepts any string after `#sort=` without verifying it exists in `SORT_KEYS`. Invalid values leave `<select id="listSort">` blank.
- **Suggested fix:** Validate the parsed field against `SORT_KEYS` and fall back to `'name'`.

### B8. History page navigation & detail-panel company click edge cases (Low)
- **Where:** `history.js` (lines 1370, 1501–1537)
- **Cause:**
  1. `history.html` has no `hashchange` listener (unlike `index.html`), so browser Back/Forward does not sync state or the open event panel.
  2. Clicking a company button inside `#hxPanel` overwrites `#hxSearch` without enabling that company's family in `state.families`, clearing conflicting event/era filters, or closing the panel—which can filter to an empty canvas behind the open panel.
- **Suggested fix:** Add a `hashchange` listener calling `readHash()` + `update()`, and when clicking a company in `#hxPanel`, ensure its family is active, clear conflicting filters if needed, and optionally close or reposition the panel on narrow viewports.

---

## 2. Code Quality & Cleanup Opportunities

- **Remove unused `keepBasemapSharp()`** (`app.js`, lines 755–769): Superseded by `startFlightBasemap()`.
- **Simplify `markerLane()`** (`history.js`, lines 1296–1301): Three ternary branches all return `e.to.concat(e.from)`; simplifies to `e.type === 'divestment' ? e.from : e.to.concat(e.from)`.
- **Clean up no-op arithmetic** (`history.js`, lines 665 and 690): Remove `- k * 0` (or intentionally stack coincident deal rug ticks) and `+ 0`.
- **Merge duplicate CSS rules** (`history.css`, lines 29–30 for `.hx-stat-pending dd`; lines 275–279 for `.hx-howto-art { display: none; }`).
- **Update stale pre-CSI brand leftovers** (`styles.css`, lines 2 and 225–228): Header comment and `::selection` still use `#d4910a` instead of CSI Yellow (`--brand-yellow`).
- **Align font weight with loaded Inter weights** (`styles.css`, line 1217; `index.html`, line 28): `.viz-tile-value` uses `font-weight: 650`, while Google Fonts only loads static `400;500;600;700` weights.
- **Deduplicate theme & contractor color maps across pages**: `initTheme()`, `THEME_ICONS`, and `CONTRACTOR_COLORS` / `FAMILY_COLORS` are duplicated between `app.js` and `history.js`. Moving shared theme wiring into `theme-init.js` (or a small shared script) prevents drift.
- **Tighten `history.html` CSP** (`history.html`, line 6): `connect-src 'self'; base-uri 'self'` can be tightened to `'none'` to match `index.html`, since `history.html` makes no network requests.

---

## 3. UI & UX Upgrade Suggestions

### Map & Filtering
1. **Make Map Key rows interactive filters** (`app.js`, lines 1392–1395): Let users click a contractor row (in Contractor mode) or availability row (in Availability mode) to filter directly from the legend when the sidebar is collapsed.
2. **Add an Availability / "Coming Free" filter**: There is currently no way to filter List or Insights down to the exact "Open now" / "Free within 9 months" rigs highlighted on the map. Adding an Availability facet—or making the **Coming Free** KPI tile act as a toggle—bridges the map's main visual encoding into every view.
3. **Add a "Zoom to fit" button inside `.filter-pill`** (`index.html`, lines 278–281; `app.js`, lines 1135–1136): Because `applyFilters()` only auto-fits when zero matching rigs are in the current viewport, ticking a region like *North Sea* from world view leaves the map zoomed out. A compact `Fit` action beside `Clear filters` (or auto-fitting when Region/Country changes) removes manual zooming.
4. **"Filter map to changed rigs" from the Changes dialog**: Let users jump from the Changes modal straight to a filtered map/list of only rigs in `CHANGES.rigs` to see where recent fixtures and roll-offs occurred geographically.

### Detail Panel & List View
5. **Show per-rig Disclosed Backlog in the Detail Panel** (`app.js`, lines 1640–1647): `rig.derived.backlog` is already computed for every rig; displaying it in `.detail-grid` when `> 0` adds asset-level scale beside day rate and booked-to date.
6. **Enable Previous / Next stepping in Map and Insights views** (`app.js`, lines 1571–1582): Currently hidden outside List view. Keeping the stepper active on the Map (gliding between filtered rigs) and adding `[` / `]` keyboard shortcuts speeds up fleet reviews.
7. **Add a "Copy link" button to the Detail Panel header**: Surfaces the existing `#rig=...` deep-linking capability with brief `"Copied"` feedback.
8. **Upgrade the mini Contract Timeline in the Detail Panel** (`app.js`, lines 1503–1557): Replace native `title=""` tooltips with instant hover/tap tooltips (or cross-highlight the corresponding row in the "All contracts" table underneath). Also make `Show earlier contracts` (`app.js`, lines 370–376) a collapsible toggle instead of a one-way button that removes itself.

### Insights View
9. **Extend click-to-filter beyond Fleet Mix**:
   - **Contractor Runway** rows → toggle that contractor filter.
   - **Who the work is for** bars → filter/search by that customer.
   - **Day rates by start date** scatter points (`insights.js`, lines 446–506) → click a dot to open its rig detail panel, and consider a subtle dashed reference line for the current median floater rate.
10. **Add a Sort / Group toggle to the Contract Timeline** (`insights.js`, lines 609–658): Let users switch the Gantt ordering between `Booked to`, `Contractor`, `Region`, and `Day rate`.

### History Page (`history.html`)
11. **Add a "Reset filters" button in `#hxEmpty`** (`history.html`, line 141) and match the `/` search shortcut from `index.html`.
12. **Add a left-edge horizontal scroll cue on the timeline**: Since the chart opens scrolled all the way to the right (`Today`), a subtle left-edge fade mask when `scrollLeft > 0` (plus a small `← Earlier decades` button or drag-to-pan) makes the earlier history easier to discover on desktop.
