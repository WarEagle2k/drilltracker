# DrillTracker

An interactive map and contract tracker for a curated set of offshore drilling rigs: drillships, semisubmersibles and selected jackups, with their current and announced contracts.

Live site: https://wareagle2k.github.io/drilltracker/

## What it covers

- **A curated set, not complete fleets.** The rigs are chosen by hand from the major offshore contractors. Most are contracted floaters; cold-stacked rigs are not tracked, and nor are platform rigs that contractors run on operators' own installations (for example Valaris's (now Transocean's) management of BP's Thunder Horse and Mad Dog rigs in the US Gulf), since they don't move between fields or customers. Counts such as "Contracted Share" describe this set, not the market.
- **Public sources only.** Contractor fleet status reports, company releases and results, operator and regulator announcements, trade press, and AIS position reports. Each rig records its latest source and that source's date.
- **A snapshot.** `DATA_AS_OF` in `rigs.js` is the date the data was last checked. The app computes every status, "time left", booked-to date and backlog figure as of that date, not the viewer's clock. If the data is more than 45 days old, a banner says so.
- **Positions are approximate** unless marked otherwise. Most rigs are placed in their operating area. A marker with a white centre dot is a reported position (AIS or a named field).

## Disclaimer

Compiled from public disclosures and believed accurate as of the data date, but not checked against the contractors' own records. Day rates and contract terms are often undisclosed or approximate. Not investment advice.

## Licence

No licence is granted. The code and the compiled data are © Chris Walker, all rights reserved. Ask before reusing them.

## How the numbers are worked out

**Status** (activity on the data date) is derived from each rig's contracts:

| Status | Meaning |
|---|---|
| Working | A contract (or an option continuing one) covers the data date. |
| Committed | The rig has an announced contract that has not started yet. |
| Available | No current or announced contract. |
| Unconfirmed | Set by hand (`statusOverride`) when the last known contract has ended and no source says what happened next. |

A contract dated only to a month or quarter ("Oct 2026", "Q4 2026") counts as started once that month or quarter is over, or straight away if it directly continues an earlier contract.

**Firmness** is separate from status and describes contract certainty: Firm, LOI (letter of intent or award), Conditional (awarded subject to approvals) or Option (priced or unexercised).

**Booked to** follows the rig's awarded contracts (not options) from the data date, or from its first commitment, and treats gaps of up to 140 days as continuous (fleet status reports show mobilization and contract preparation of up to about 135 days between contracts). "Open now" means nothing is booked; "Undisclosed" means the latest contract has no published end.

**Coming free**: open now, unconfirmed, or booked for less than 9 months. On the map these are the Brick and Coral markers (Coral and yellow in the dark theme); in the list, rows with an edge in the same colours, with the same counts as the map key.

**KPIs**

- *Contracted Share*: Working + Committed rigs ÷ rigs shown.
- *Coming Free*: rigs open now, or whose booked work ends within 9 months, plus unconfirmed rigs: the open-now and free-within-9-months markers on the map.
- *Booked Runway*: the median time until each rig's booked work runs out (awarded work, followed across short gaps). Open rigs and rigs whose booked work has no published end are left out.
- *Avg Floater Rate* (in thousands of dollars a day): mean disclosed day rate of the drillships and semisubmersibles shown, using the current contract (or the next one for rigs not yet working). Jackups are excluded. Insights compares the median floater rate running now with the median of rates starting later. When fewer than five rates are disclosed, the count is highlighted.
- *Disclosed Backlog*: for firm contracts with a disclosed rate, days remaining after the data date × day rate, including follow-on contracts and rate steps. Options, LOIs and conditional awards are excluded, as is any rig without a disclosed rate.

## Map

Markers are coloured by **availability** by default: open now, free within 9 months, or booked for 9 months or more. The map key switches to colouring by **contractor**; the seven contractors with six or more rigs each have a colour, and the rest share one "Other contractors" grey there, though the filters, list and details still name them. The colours are theme tokens (`--contractor-*` in `styles.css`), chosen with a palette validator so every pair stays distinct to normal and colour-blind vision, and lighter in dark mode so each clears 3:1 on the map. Marker size shows the rig type; zoomed in (from zoom 6), markers become side-view silhouettes of a drillship, semisub or jackup, in the same colours. A dot marks a reported position: in the centre of a disc, or under a rig. Each cluster shows its count, with a ring giving the mix of what's inside. The map key explains each of these, with counts for the rigs shown, and folds away to its header. Hovering over or focusing a marker shows a summary, and selecting it opens the details. Selecting a cluster glides to its rigs, stopping a little short of a tight fit so a spread-out basin keeps some context; Zoom to the rigs shown, the details pane's Map button and ticking a region or country glide too (all jump instead if your system asks for less motion). Rigs stay clear of the map's buttons and key. On a phone, the filters and the map key start folded; held sideways, the KPIs shrink to one row so the map keeps most of the screen.

## Rig details

Selecting a rig opens its details: the rig type's silhouette in its map colour, status, day rate, customer and booked-to date (plus full option runway where priced or unexercised options extend further), location, specs, a contract timeline and every recorded contract with its source (linked when a `sourceUrl` is recorded). The timeline puts the current and upcoming contracts on one strip against today, marked by year and looking back at most six months, so follow-on work and gaps show; a contract with no published end fades out. Pointing at or tapping a segment previews that contract and highlights its row in the table below. Beneath it, a line says how long the current contract has left and how far the booked work runs. A rig with nothing current or ahead shows when its last contract ended and for whom. If the rig changed since the previous refresh, a box under the day rate says how. Ended contracts stay in the contracts table, greyed; beyond the latest two they fold away. Previous and Next (or `[` and `]`) step through the filtered rigs without closing the panel, gliding the map to each rig when on the map view.

## Filtering

Filters start empty, and an empty group doesn't filter. Ticking options narrows the rigs shown. Options within a group combine with OR (Brazil or Guyana); groups combine with AND (and Drillship). Search matches all space-separated words across a rig's fields and notes, ignoring accents (`var energi` finds *Vår Energi*). The number beside each option is how many rigs it has within your other choices. Options that would show nothing are greyed out, so only the search can produce an empty result. Active filters appear as removable chips above the list, and as a summary over the map. Each group folds away (the browser remembers which), says how many of its options are ticked, and has its own Clear; Country, Environment, Class and Customer start folded. **Availability** comes first and uses the map's colours (open now, free within 9 months, booked 9+ months), so the list and Insights can show just the rigs the map highlights; ticking open now and free within 9 months gives the rigs counted in the Coming Free tile. The contractor colour dots show while the map is coloured by contractor. On a phone, the filters open over the map and a Show button closes them.

## Insights

Every chart follows the filters and has a table view of the same numbers. Hover, tap or focus a mark to read its values.

- **Booked a year out**: the share of rigs with awarded work (firm, LOI or conditional) twelve months after the data date.
- **How much of the fleet is booked**: rigs under contract each month for three years, layered by the firmest contract covering that month. Contracts with no published end are counted for six months.
- **When rigs come free**: rigs by the quarter their booked work ends. Quarters starting within nine months are highlighted.
- **Day rates by start date**: every disclosed rate period, by rig type, with a half-year floater median trend line and a reference line for the current median floater rate. Selecting a point (or pressing Enter on a focused point) opens the rig's details.
- **Contractor runway**: the share of each contractor's rigs with awarded work, quarter by quarter. Selecting a contractor toggles it as a filter.
- **Who the work is for**: rig-years of awarded work after the data date, for the top ten customers. Work for undisclosed customers is listed last. Selecting a bar toggles that customer as a filter.
- **Fleet mix**: rigs by status, type and region. Selecting a row filters by it, and selecting it again removes the filter.
- **Contract timeline**: one row per rig, one bar per contract. The year axis stays in view as you scroll, and selecting a row opens the rig's details.

Colours follow the CSI brand: a Charcoal header bar with CSI Yellow, Slate for links and selected states in the light theme, and a charcoal dark theme where CSI Yellow does that job. CSI Yellow is never used as text on white (1.5:1); it appears as a fill under Charcoal text or on Charcoal. The CSS variables at the top of `styles.css` hold every colour.

Chart and map colours follow the job they do. Availability on the map is Brick (open now) and Coral (free within 9 months), with grey for the rest; the dark theme uses Coral and a muted yellow, since no brand red is lighter than Coral. Contract firmness is an ordered scale from Slate to Steel Blue. Rig type uses three categorical colours (blue, Coral, teal) plus a marker shape each. The heatmap uses five steps of Deep Teal. All were checked for colour-vision deficiency and contrast against both themes, and the accessibility check below covers the page in both.

## Changes since the last refresh

**Changes** in the header lists what the data says now that it didn't at the previous refresh, for the rigs shown, with a count of changed rigs. Rigs are grouped by whether their booked work now runs later (more work booked), earlier (less work booked) or the same (other changes, such as a rate or customer). Each line is one change, for example "Booked to: Jul 2030 (was Mar 2027)", "New contract: bp, Jun 2028 – Jun 2030, $635k/day" or "Option exercised". Selecting a rig opens its details, and **Filter to changed rigs** narrows the map, list and Insights to just the changed rigs. Rate changes under 3% (escalations) are left out, and a date that only became more precise ("2028" to "Jun 2028") is listed under other changes. So is an end date published where there was none, since that says when the work ends, not that there is less of it.

The list is built by `scripts/build-changes.js`, which compares `rigs.js` with the data at the previous refresh in git history and writes `changes.js`. The July 15, 2026 data recorded one contract per rig, so the first list compares booked-to dates, customers and rates; from the next refresh it compares contract by contract.

## Header

The filters button shows how many filters are on, so they aren't forgotten while the sidebar is closed. **History** opens the driller family tree (below). **Changes** opens the change list above. **CSV** exports the rigs shown, with every contract, source and note; it is disabled when nothing matches. On a phone the header has no room for it, so it is an **Export CSV** link in the footer. The **?** button replays the intro tour (on a phone, it's a link in the footer).

## Intro tour

On a first visit, a short tour opens: a pointer moves to each part of the page (the headline numbers, filters, map, map key, views, Changes, CSV) while a spotlight dims the rest, and a card explains it. Back, Next, Skip and Escape work as you'd expect, and "Don't show this again" (ticked by default) is remembered in the browser. It doesn't open on a link to a particular rig. Replaying it switches to the map for the duration, then returns to the view and rig you had open. The steps live in `tour.js`; raise `TOUR_VERSION` there to show the tour again to everyone after a material change to the page.

## Driller history

`history.html` is a family tree of the drillers on the map: how each came to be through mergers, acquisitions, spin-offs, renames, restructurings and major fleet deals, as far back as the sources go (1915 for the earliest drilling company).

- **Fewer, bigger drillers** opens the page: one line showing how many separate companies today's rig-map drillers were, year by year (from its founding, or first recorded event, until the deal that ended its independence), with the peak, the 1990s low, the 2000s rebound and today labelled, a tick under the line for each deal, a year-by-year readout on hover and a table of the numbers. A pending merger between two of today's drillers shows as a dashed step.
- **At a glance** follows: one card per driller with its number of companies, how far back it goes, a miniature of its family tree (every company as a hairline on one shared time scale, today's company bold, its biggest deals as dots) and those deals listed with any pending one; a card jumps to that family on the timeline. A short "how to read" guide with a small example sits above the timeline.
- **The year axis sticks** to the top of the window while you scroll through the families, and keeps in step when the chart scrolls sideways. The how-to-read guide sits above the filters, so the filters and the key are right above the chart they control.
- **On phones** the at-a-glance cards become a swipeable row, the driller chips a single scrolling row, and the guide a short phone-specific note; the timeline becomes one vertical story per family, oldest first, on a spine in the family's colour: its miniature tree, then its events, headline deals in bold, with foundings, renames and small deals folded behind a button. The same filters and detail panel apply, and the list view is still a tap away.
- **Each family** starts with a one-line story ("Noble brings together 11 other companies, going back to 1921. The biggest steps: …"). Its **biggest deals** are large, labelled marks with their names above the lanes (stacked into extra rows when deals bunch up; notes under a lane are dropped rather than drawn over a name). Minor events (renames, listings, divestments, fleet deals under US$200 million and internal reorganisations) are small, quiet marks so the deals that shaped each company stand out; they stay clickable, and an event-type filter draws its type full size. Within a family, what today's driller spun off, set up or bought rigs from sits above its line and what it brought together sits below, and companies are ordered so the curves between lanes cross as few other lanes as possible (six crossings on the whole page, all in Seadrill). Every other decade is lightly shaded so the stretched busy years are easy to see: chosen by stated US-dollar value or, where none is given, by how much of the family's history a deal brought in, favouring the deals that built today's company directly. Families with more than six companies open compact (today's company, its main line and the companies behind its biggest deals), with a button to show them all; a search or event filter shows every company.
- **One lane per company**, grouped by the present-day driller it ended up in, in that driller's map colour. Lanes join where a company merged into or was bought by another, branch where a business was spun out, and carry a tick where a company was renamed. A company whose founding date is unknown starts, faded, a few years before its first recorded event.
- **Companies outside the tree** (parents such as Schlumberger or Loews, oil companies, and outside buyers such as Shelf Drilling) are not drawn as lanes; they appear as text where they touch a lane ("from Loews", "→ Hercules Offshore").
- **Pending deals** are dashed: currently Saipem–Subsea7 (agreed, not completed). Transocean–Valaris closed on Dec 1, 2026, so the Valaris family is now part of Transocean's and its rigs are listed under Transocean; they keep their names, and each keeps the Valaris report it was sourced from.
- **The two pages link to each other**: a rig's details link to its contractor's family (`history.html#family=Transocean`), and each family links to its rigs on the map (`index.html#contractor=Transocean`). A "Jump to the timeline" link under the intro skips the chart and cards.
- **Time is weighted by activity**: busier years are drawn wider, so the deal-heavy recent decades are readable without hiding the early history; the axis shows where each decade falls.
- **Select any point** for the deal: dates (completed and announced), value as stated, the companies on each side, and its sources, each marked Primary (company or official), Press or Reference (encyclopedias, Wikipedia, company-history books). Where sources disagree, the details give both. A source that was cited but not opened (a few SEC filings seen only in search results) is marked as such.
- **Filters** (drillers, search, event type, start year) apply to the timeline and to the **List** view, which shows every event in date order. The URL hash keeps them, plus an open event (`#ev=…`).

The data is in `history-data.js` and is checked by `scripts/validate-history.js` (ids resolve, dates are valid and in order, every event has a source, every present-day driller is a contractor in `rigs.js`). More than nine in ten events (232 of 245) have a primary source (company releases, reports, history pages, court and company-register records); the rest, mostly before the 1990s, rest on press or reference works and are labelled as such. An independent audit (Grok, Nov 8, 2026) checked 70 events against 52 sources; its verified corrections are applied. Companies that still exist but are not on the rig map are marked `active`; outside companies (parents and buyers shown only as names) need no founding date.

## Sharing a view

The URL hash keeps the view, search, filters, sort and open rig, so a link reproduces what you see. For example:

```
#view=list&region=South+America&type=Drillship&sort=-dayRate
#rig=rig-018
```

A filter lists the values shown, comma-separated; a filter that isn't in the link isn't applied.

## Files

| File | Contents |
|---|---|
| `index.html` | Page markup only. No inline scripts or handlers, so it carries a Content-Security-Policy. |
| `rigs.js` | The data: `DATA_AS_OF` and `RIG_DATA`. |
| `changes.js` | What changed since the previous refresh. Generated by `scripts/build-changes.js`; don't edit it. |
| `app.js` | App logic: derived fields, map, filters, list, URL state, CSV export. |
| `insights.js` | The Insights view: calculations and charts. |
| `tour.js` | The intro tour: its steps, the spotlight and pointer, and when it opens. |
| `styles.css` | Styles. Theme colours, including status and firmness colours, are CSS variables. |
| `theme-init.js` | Applies the saved theme before first paint. |
| `basemap.js` | World outline from Natural Earth (public domain), built by `scripts/build-basemap.js`. |
| `icons/` | Rig-type silhouettes for the zoomed-in map: alpha masks built by `scripts/build-icons.py` from `icons/src/` (generated with GPT Image via Higgsfield). |
| `vendor/` | Leaflet 1.9.4 and Leaflet.markercluster 1.5.3, served from the site rather than a CDN, with their licences. The version is in the path, so a new version is a new folder. |
| `history.html`, `history.js`, `history.css` | The driller family tree page: markup, layout and styles. |
| `history-data.js` | The family tree data: companies and the events that link them. Checked by `scripts/validate-history.js`. |
| `og-image.png` | The 1200×630 card shown when the link is shared. It includes a screenshot, so its figures are a snapshot. |

There is no build step. Serve the folder with any static server, or open `index.html` directly.

## Data format

Each rig in `rigs.js`:

| Field | Notes |
|---|---|
| `id`, `name` | `rig-NNN`; both unique. |
| `contractor` | The company that runs the rig. Must have a colour in `CONTRACTOR_COLORS` in `app.js`, or be listed in `OTHER_CONTRACTORS` to share the "Other" colour. |
| `owner` | Set only when someone else owns the rig (for example Northern Ocean for a rig Odfjell manages); otherwise `null`. |
| `type` | `Drillship`, `Semisubmersible` or `Jackup`. |
| `generation` | Floaters only (`6th Gen`, `7th Gen`, `8th Gen`); `null` for jackups and for older floaters outside those classes (the note says so). |
| `jackupClass` | Jackups only (`Modern`, `Modern Premium`); otherwise `null`. |
| `environment` | `Harsh`, `Ultra-Harsh` or `null` (benign). |
| `waterDepth_ft`, `hookload_tons`, `buildYear` | Numbers. |
| `region` | One of six markets: Gulf of America, South America, North Sea, West Africa, Mediterranean & Black Sea, Asia Pacific. |
| `country` | Where the rig is now, or `null` if undisclosed. |
| `lat`, `lng`, `position` | `position` is `ais`, `field` or `area` (approximate). |
| `statusOverride` | `null`, or `Unconfirmed`. |
| `source`, `asOf`, `sourceUrl?` | The latest source checked, its date (`YYYY-MM-DD` or `YYYY-MM`), and an optional `http(s)` link to it; `null` if not recorded. |
| `contracts` | Ended, current and announced contracts, see below. Keep ended contracts: they are the rig's history and the day-rate record, and the change list warns if one is deleted. |
| `note` | Free-text background. |

Each contract: `{ customer, start, end, dayRate, firmness, note? }`. `customer` is a normalized name or `null` if undisclosed. `start` and `end` accept `Jul 2026`, `Q2 2027`, `Early/Mid/Late/End 2027` or `2028`; `end` is `null` if undisclosed. `dayRate` is USD per day or `null`. Write a rate step as two contracts in a row.

Use `null` for anything missing. The validator rejects placeholder strings such as `"None"`, `"-"` or `"Undisclosed"`.

## Refreshing the data

1. Run `node scripts/stale-report.js` (or `--today`; a monthly GitHub Action in `.github/workflows/stale-triage.yml` also updates a checklist issue on the 1st of each month) to list unconfirmed rigs, contracts ending soon and aging sources grouped by contractor, then edit `rigs.js`: update the contracts, `source`, `asOf` and `note` for each rig you checked, and set `DATA_AS_OF`. Don't delete contracts that have ended; correct or extend them in place, so the change list can match them.
2. Run the checks (or run them all at once with `node scripts/check.js`, adding `--a11y` for Chrome smoke and accessibility checks):
   ```
   node scripts/validate.js
   node scripts/test-dates.js
   node scripts/test-filters.js
   node scripts/test-insights.js
   ```
   Before a pull request that changes the page, also run the accessibility check (it needs Chrome and, once, `npm install --no-save axe-core@4.14.0`):
   ```
   node scripts/test-a11y.js
   ```
   `validate.js` fails on errors; `--strict` also fails on warnings. `test-dates.js` tests the date and contract logic with a fixed data date, so it does not change with a refresh. The same checks run on every pull request and push to `main` (`.github/workflows/test.yml`), along with a check that `changes.js` matches the data and the accessibility check: axe-core runs in headless Chrome against 31 states of the two pages (each view, both themes, the details pane, dialogs, the intro tour, phone layouts and the driller history page) and fails on any WCAG 2.2 AA or best-practice problem.
3. Build the change list, then stamp the asset versions so browsers fetch the new files instead of cached ones (CI fails if you forget either):
   ```
   node scripts/build-changes.js
   node scripts/stamp-assets.js
   ```
   Commit the refresh before the next one starts: the change list finds the previous refresh as the last commit with a different `DATA_AS_OF`.
4. After a major refresh or merger, regenerate the social preview card with `node scripts/build-og-image.js`, then open the page and spot-check a few rigs.

The research toolkit that produces the refresh (`data-updates/`) is kept out of the repository.
