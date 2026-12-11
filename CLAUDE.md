# Ella Baché Analytics Dashboard

Internal web dashboard for the marketing and business team. It replaces the Looker Studio reports.
Sales and customer data come from BigQuery. Website, email and store data come **live from APIs**
(GA4 Data API, ActiveCampaign API, Shopify API only if needed). There are **no scheduled queries,
summary tables or nightly jobs**: the backend fetches on request and caches.
Status: pages 1–6, 8 and 9 (Customer Sales – Products, Treatments; Trends; Salons year on year; Lifetime value; Ecommerce channels; NPS over time; Gift products) built and tested, backend + frontend; page 7 (Sources) to do.
Ecommerce channels (`/ecommerce`, 9 Dec 2026): `services/ecommerce_store.py` (Shopify ShopifyQL via `clients/shopify.py`), `ecommerce_channels.py` + `ecommerce_bookings.py` (GA4 Data API via `clients/ga4.py`, EB channel grouping, helpers `ga4_reports.py`), `ecommerce_ad_spend.py` (`queries/ecommerce/ad_spend.sql`, Hevo Google/Meta tables, Looker's rules; Google "Store Location" campaigns = **Salon local ads**, in **All ad spend** (the big number) but not in **Online ads** = Google + Meta (`OnlineAdsRow.jsx`), which the returns use, owner 11 Dec 2026), `pages/EcommercePage/` (Online store: Shopify, channels, bookings); ad spend + ad efficiency (`ecommerce_efficiency.py`, `/api/ecommerce/ad-efficiency`; no insight cards) are their own page **Ads** (`/ads`, `pages/AdsPage/`; three parts picked from a **sidebar submenu** under Ad performance (owner, 11 Dec 2026, page too long; `?tab=`, `useAdsTab.js` (`ADS_TABS`), `SubMenu` in `Layout.jsx` (menu item `tabs`), each part loads only its own data, ad spend always for the header): **Overview** = Ad spend (hero All ad spend + spend per month side by side, Online ads row) → Return on ad spend (`AdReturnSection.jsx`, 4 cards); **Search** = Brand vs non-brand search; **Campaigns**; long pages: split into a sidebar submenu like this (add `tabs` to the menu item); also brand vs non-brand search `paid_search.py` and a Campaigns table `ad_campaigns.py` + `ad_campaign_rows.py` + `ad_campaign_types.py`, `/api/ecommerce/ad-campaigns`; split 10 Dec 2026 so each can grow); Online store split again 10 Dec 2026 (owner: too many reports, slow to load) into **Online store** (`/ecommerce`: Shopify performance, visit-to-purchase funnel as columns + step rates per month + "Conversion by segment" table by device / source / landing page (landing page groups such as Treatments from the page address, `landing_pages.py`) (`ecommerce_funnel*.py`, `funnel_*.py`, `pages/EcommercePage/funnel/`; no key-findings text, owner 10 Dec 2026), month by month, new vs returning), **Online bookings** (`/bookings`, `pages/BookingsPage/`: GA4 booking summary, conversion per month, drop-out, by channel) and **Traffic sources** (`/traffic`, `pages/TrafficPage/`: GA4 channels; page 7 starts here); shared hooks/config stay in `pages/EcommercePage/`; sidebar name = page title, short business terms (owner, 10 Dec 2026: Product sales, Treatment sales, Salon performance, Gift product performance, Customer trends, Customer lifetime value, Net Promoter Score (NPS), Online store performance, Online bookings, Traffic & acquisition, Ad performance; breadcrumb sections Sales / Customers / Online); no help text under page titles (owner, 10 Dec 2026); never the BigQuery GA4 export (owner: not accurate). GA4 login: app login, or `APP_GA4_IMPERSONATE_ACCOUNT`; Shopify token in `backend/.env` only. See docs/metrics.md.
Audit 10 Dec 2026 (details in docs/metrics.md "Dashboard audit changes"): every month-by-month chart shows the last 13 months up to the end date whatever the start date (score cards follow the dates); unknown buckets last + grey; gift cards out of product lists; category name merges in `services/sales_category_names.py`; sales pages have a Month by month trend (`SalesMonthlyTrend.jsx`) and a Salons vs Shopify donut (`SalesChannelDonut.jsx`); Online store has an Australia / All countries switch (`?country=`, default Australia, visits / conversion / funnel only; `hooks/useCountry.js` shared with Traffic); Ads has a spend vs return scatter (`CampaignScatterChart.jsx`); NPS has a mix chart (`NpsMixChart.jsx`) and a comments `DataTable` without reply text (it contains first names); Lifetime "Where they buy" is a donut (`BuyerGroupsDonut.jsx`).
Frontend speed (10 Dec 2026): pages load on demand (`pages/pageLoaders.js` → `React.lazy` in `App.jsx`; add new pages there), sidebar hover prefetches a page, ECharts prefetched when idle, React / router / TanStack in a `vendor` chunk (`vite.config.js`); backend `cache.py` runs a missing key once when several requests ask at the same time.
BigQuery cost (dry runs, 10 Dec 2026): `customer_transactions` is **not partitioned or clustered**, so every query reads the full columns whatever the dates (30 days = 1 year = ~1 GB per query; Products page ~6 GB, Treatments ~5 GB per cold load / filter change). Sales breakdowns by category / state / salon share one `GROUPING SETS` query (`queries/sales/breakdown_all.sql`). Independent GA4 / BigQuery calls run together via `services/parallel.py` (never Shopify: one at a time on purpose). ShopifyQL budget = 1,000 points a minute, charged per field per day (visits by month for a year ~264, 13-month funnel ~390, device split 90 days ~90; "COMPARE TO" costs the same as two queries); finished months are cached for hours on their own (`services/shopify_months.py`), only the end date's month is fetched again (10 Dec 2026). The dev server restarts on every backend edit and empties the cache, so local cold loads hit the budget more than production. [ASK] owner: partition `customer_transactions` by `purchase_date` and cluster by `data_source, item_type` in the sync (biggest saving; needs a pipeline change).
NPS over time (`/nps`, 9 Dec 2026): `services/nps.py` (+ `nps_comments.py`), `queries/nps/*.sql`, `pages/NpsPage/`; from the individual answers in `raw.stamped_nps_comment` (matches Looker's 36 months), dates only, changes in points, comments without names or emails.
Lifetime value (`/lifetime-value`, 9 Dec 2026): `services/lifetime_all.py` (all buyers, `sv_customer`, filters ignored) + `lifetime_active.py` (customers who bought in the dates, history up to the period end, `customer_transactions`), `queries/lifetime/*.sql`, `pages/LifetimePage/`; each customer counted once (Looker averaged lifespan per item row); see docs/metrics.md.
Gift products (`/gifts`): `services/gifts.py` + `gifts_calc.py`, `queries/gifts/*.sql`, `pages/GiftsPage/`; numbers from BigQuery only (Shopify orders + `raw.gift_products`), gift = $0 Shopify line, offers worked out from the orders; since 10 Dec 2026 the **BOGOS API (read-only, `clients/bogos.py`, only `GET /app/offers/gifts`; never the endpoints that change or sync anything)** gives the Offers table: one row per BOGOS gift offer with an iOS on/off switch (`components/StatusToggle.jsx`, read-only), numbers from the orders via the order note attribute `__bogos_tracking` (BOGOS offer ids per order; matches BOGOS's own report) (`services/bogos_offers.py`, `gifts_offers.py`, `gifts_offers_page.py`, `OffersTable.jsx`; own endpoint `/api/gifts/offers?view=&offset=&limit=`, 10 at a time with "Load more" (BOGOS has no paging, so the backend slices); the old offers worked out from the orders were removed); BOGOS has no usage numbers. Key in `backend/.env` (`BOGOS_SHOP`, `BOGOS_SECRET_KEY`, `BOGOS_VERIFY`, live account). Looker's gift Sales / AOV were ~3× too high (order value repeated per gift line); see docs/metrics.md.
Salons YoY (`/salons`): `services/salons_summary.py` + `salons_monthly.py`, `queries/salons/*.sql`, `pages/SalonsPage/`; computed from `customer_transactions` (not `salons_data_yoy`, see docs/metrics.md). Shared chart: `components/MonthlyTrendChart.jsx`. Opens on the last 30 days (owner, 9 Dec 2026; was 1 Jan – today like Looker), chart switch All / Active / Inactive, table month picker (one month = Looker's column); the month in progress is compared with the same days last year, never the full month.
Sales pages share one implementation: `services/sales_*.py` + `queries/sales/*.sql` (section scope from `sales_sections.py`) and `components/SalesPage.jsx`; a page only adds its `pageConfig.js` + `metricHelp.js`. Routes: `/products`, `/treatments`, `/trends`, `/salons`, `/gifts`, `/lifetime-value`, `/nps`, `/ecommerce`, `/bookings`, `/traffic`, `/ads` (React Router). Trends reads `customer_transactions` since 8 Dec 2026 (`services/trends.py`; the old `customer_counts_monthly` counted only Shortcuts Enterprise salons); its "new" = new to the channel (first-ever purchase there), plus "new with email/phone". Since 9 Dec 2026 Trends uses the shared `FilterBar` (date picker, opens on the last 30 days, up to 10 years via `TrendsFilters`) with Salon + Data source pills and the channel switch as `extra`; filters choose who is counted, not who is "new".

Tags used below: **[BQ]** checked in BigQuery · **[DOC]** from the team's documents, not re-checked ·
**[INFERRED]** reasoned, not confirmed · **[ASK]** unconfirmed: ask the owner, do not assume.

---

## 1. Hard rules (apply to every task)

ALWAYS
1. Check a number against its source before you report or ship it.
2. Query BigQuery for data facts. If you cannot, say "unverified". Never answer data questions from memory.
3. Pass `projectId: "ellabache-singleview"` on every BigQuery call.
4. Filter every BigQuery query by date. Select only the columns you need.
5. State scope, period, source and caveats with every number you report.
6. Define each metric once, in the backend (a SQL view, or one named service function). Never in React.
7. Lead your answer with the result, then caveats. Keep it short and in plain words.
8. Ask the owner before any big or hard-to-undo choice. Otherwise pick the sensible default and say what you chose.

NEVER
1. Never run `INSERT`, `UPDATE`, `DELETE`, `DROP` or `CREATE OR REPLACE`. Never use the read/write `execute_sql` tool. Use `execute_sql_readonly` only. Exception: a change the owner explicitly approves.
2. Never create scheduled queries, summary tables or nightly jobs. Never change IAM or production services without approval.
3. Never use `SELECT *` or scan `customer_transactions` or GA4 history without a date filter.
4. Never print, save, log or commit customer-level rows (names, emails, phones, dates of birth). Return aggregates.
5. Never put secrets in code, React, tests, docs or commits. Use Secret Manager and environment variables.
6. Never use TypeScript. The frontend is plain JavaScript (`.jsx`).
7. Never present a partial month as a full month. Label it "to date".
8. Never join `reporting` or `test_dataset` (US) with other datasets (`australia-southeast1`).

---

## 2. Project snapshot

| Layer | Choice |
|---|---|
| Backend | Python 3.13 (uv), FastAPI, Pydantic, `google-cloud-bigquery`, `cachetools` |
| Frontend | React + plain JavaScript (JSX) + Vite, React Router, TanStack Query, TanStack Table |
| Charts | Apache ECharts (or Recharts) |
| Styling | Tailwind CSS v4 (modern calm navy style, light and dark mode, see section 7), Plus Jakarta Sans + Inter Variable (`@fontsource-variable/*`), `lucide-react` icons; all theme tokens in `frontend/src/theme/` |
| Hosting | One Cloud Run service in `australia-southeast1` (FastAPI also serves the built React files) |
| Auth | Cloud Run IAP; team members added by email |
| Secrets | Google Secret Manager |
| CI/CD | GitHub Actions or Cloud Build; staging + production |
| Quality | Ruff, pytest, ESLint, Vitest, Playwright (few end-to-end tests) |

No Redis or third-party cache. Caching = FastAPI TTL cache (key = endpoint + all filters), HTTP
headers, TanStack Query. Caching is required: it keeps API calls inside rate limits and BigQuery cheap.

```
Shopify ──(existing sync)───┐
Shortcuts ─(existing sync)──┼─▶ BigQuery (tables + views) ──┐
GA4 export (optional) ──────┘                               │
GA4 Data API ───────────────────────────────────────────────┤
ActiveCampaign API ─────────────────────────────────────────┼─▶ FastAPI on Cloud Run ─▶ React UI
Shopify API (only for live needs) ──────────────────────────┘   (cache + limits + IAP)
```
Use BigQuery for sales and customer data. Use a live API where BigQuery is stale or lacks the data.
The browser never calls BigQuery or any API directly; only the FastAPI backend does.
API routes live under `/api/*` and must be registered **before** the React catch-all route.

---

## 3. Data

### 3.1 BigQuery connection
- Use the BigQuery tools: `list_dataset_ids`, `list_table_ids`, `get_table_info` (schema, row count, last modified), `execute_sql_readonly`.
- Project: `ellabache-singleview`. Without `projectId`, BigQuery returns an unhelpful internal error.
- Location: `australia-southeast1`, except datasets `reporting` and `test_dataset` (US). [BQ]
- Queries are billed to the project. Cost rules:
  1. Call `get_table_info` before writing SQL; use real column names.
  2. Date-filter every query (`_TABLE_SUFFIX` for GA4 wildcard tables).
  3. Use `LIMIT` when sampling.
  4. If a query may scan more than ~5 GB, run it with `dryRun: true` first and report the bytes. Normal queries scan 0.3–4 GB.
  5. Set `maximum_bytes_billed` on every query in application code.
  6. Record verified numbers (month, value, query) in `docs/metrics.md` as regression checks.

### 3.2 Datasets
| Dataset | Holds |
|---|---|
| `raw` | Source copies: `shopify_*`, `shortcuts_*` / `hevo_shortcuts_*`, `ac_*` (ActiveCampaign), `stamped_nps*`, `typeform_appointment`, `skin_quiz`, `pipedrive_*`, ad data |
| `retool_reporting` | Cleaned tables: `customer_transactions`, `sv_customer`, `all_shopify_sales`, `customer_counts_monthly`, `salons_data_yoy`, many views |
| `customer_journey` | `fct_customer_journey`, cohort and repeat-purchase tables, `salon_treatment_customers`, email/SMS signup staging |
| `lookups` | Normalisation: product, service, salon name, state, dates |
| `analytics_320573631` | GA4 export: `events_intraday_YYYYMMDD` only (no finalised daily tables) |
| `application` | Gift-card coupon tables and views |
| `dashboard` | Does not exist. Create only with owner approval, for views only |

### 3.3 Key tables
**`retool_reporting.customer_transactions`** [BQ], ~13M rows, one row per sold item.
Columns: `customer_identifier`, `purchase_date`, `salon_name`, `salon_id`, `transaction_id`, `transaction_status`, `item_name`, `item_category`, `item_subcategory`, `item_type` (Product / Service / Shipping / GiftCertificate / BookingPrepayment …), `is_revenue`, `item_qty`, `item_amount`, `is_gift_card`, `is_uniform`, `is_ellabache_product`, `data_source` (Shopify / Shortcuts Enterprise / Shortcuts POS).
Has **no product ID** and **no booking-source flag**.

**`retool_reporting.sv_customer`** [BQ], ~1.28M rows, the Single View (one row per customer): identity (name, email, mobile, gender, dob, city/state/postcode), email/SMS subscription flags, source IDs (Shopify, Pipedrive, Shortcuts), order counts and values (total / online / salon; products / services / gift cards), first and last order, visited salons, products and services bought, `customer_segment`.

**GA4 booking funnel** [BQ] (in `events_intraday_*`): `shortcuts_booknow_click` → `shortcuts_selected_salon` → `shortcuts_services_selected` / `shortcuts_employee_selected` → `shortcuts_selected_date_time` → `shortcuts_booking_success`. Other events: `website_booknow_*`, `book_now_*`.

### 3.4 Freshness (checked 24 Nov 2026; re-check before relying)
| Source | State |
|---|---|
| `raw.shopify_*`, `customer_transactions`, `sv_customer`, `all_shopify_sales` | Fresh (hours) |
| GA4 `events_intraday_*` | Fresh |
| `raw.ga4_channel_data`, `raw.ga4_transactions_channel` | **Stale** (months): do not use |
| `raw.ac_*` (ActiveCampaign) | **Stale** (~22 months): use the ActiveCampaign API instead |
| `raw.shortcuts_*` legacy tables | Stale; live salon data arrives another way [ASK] |

### 3.5 Business facts
- Single View syncs to ActiveCampaign once a day via Make; a callback scenario emails the dev team a success/failure report. Customer key = email/phone match. [DOC]
- Sales sources: Shopify (online), Shortcuts Enterprise and Shortcuts POS (salons). [BQ]
- Fiscal year runs July–June (FY25/26 = Jul 2025–Jun 2026). [DOC]
- Business is Australian; GA4 daily tables appear to roll over at Sydney midnight [INFERRED]. The owner works in Asia/Kathmandu (UTC+5:45). Always state dates and time zones explicitly.

---

## 4. Metric definitions (keep `docs/metrics.md` in sync)

| Metric | Definition |
|---|---|
| **Online booking conversion rate** | `COUNT(shortcuts_booking_success) ÷ COUNT(shortcuts_booknow_click)`. Count **events**, not sessions. Divide monthly totals; never average daily percentages. Online widget only, not total salon bookings |
| **Top products** | `item_type='Product'`, `transaction_status='Completed'`, `is_revenue=1`, `is_gift_card='Not Gift Card'`; exclude freebies (`item_name LIKE '%GWP%'` or `'%100% off%'`, or amount ≤ $5). Always say **online only** or **all channels**, and **by units** or **by revenue** |
| **Top treatments** | `item_type='Service'`, completed, `is_revenue=1` (salon data) |
| **Fiscal period** | Jul–Jun; always show the period on the page |

When a metric has two valid definitions, name the scope on the chart ("online store only", "all channels").
Known good check: Oct 2026 conversion = 2,396 ÷ 17,475 = 13.7%.

---

## 5. Known data quirks (account for these; do not rediscover)

1. GA4 export has only `events_intraday_*` tables. Query them with a tight `_TABLE_SUFFIX` date filter, or use the GA4 Data API. Materialised views cannot be built on wildcard tables, so none are used.
2. GA4 days missing: 19, 20, 21 May 2026.
3. About 35% of `shortcuts_booking_success` events have no user or session ID (fired on `home.shortcutssoftware.com`; cross-domain tracking gap). Count events, not sessions, for this funnel. The Shortcuts widget runs in an iframe, most users are on iPhone (Safari blocks third-party cookies) and the widget needs cookie consent, so GA4 **undercounts** bookings [owner, 27 Nov 2026]. Official website-booking count = Shortcuts appointment tag `TagName = 'OLB'` (Enterprise SQL Server, ~6–23% above GA4, Jun–Oct 2026); use GA4 only for funnel drop-off trends. `IsBookedByCustomer` is broader (~1.9× OLB, all created by system user 0 = self-service, probably website + app) [SQLSERVER].
4. `shortcuts_booknow_click` only exists from 15 Jun 2026. June conversion is overstated. Chart conversion from **1 Jul 2026**.
5. `website_booknow_*` events only exist from 17 Sep 2026. Adding them to the denominator lowers the rate (Oct: 13.7% → 8.3%) and creates a fake downward trend. For trends use `shortcuts_booknow_click` only, unless the chart starts 1 Oct 2026.
6. `customer_transactions` has no product ID and no online-booking flag, and `purchase_date` is the sale/visit date, not the booking-created date. GA4 bookings (~10–11% of Shortcuts treatments) cannot be matched one-to-one without a Shortcuts booking export.
7. Many items have a blank category (mostly salon sales). Product "type" labels were inferred from names: [ASK] before showing them as fact.
8. The same product appears under different names across systems (e.g. "Special Eye Cream" vs "Special Eye Cream 30mL"). Merge deliberately and say so.
9. GA4 volume swings (Jul–Sep spike, Oct drop, one 746K-event day in July) have no confirmed cause. Do not treat them as a pipeline failure.
10. Salon customers with no email/phone get a new `customer_identifier` almost every visit, so ~90% of them are tagged `New Customer` (Oct 2026: 981 of 1,091; with contact: 2,135 of 21,828). They make up ~35% of "new" salon customers but only ~1% of returning ones. Any "new customers" figure is inflated by them: report it both ways (all vs with email/phone only) [BQ, 26 Nov 2026].

---

## 6. Code structure

```
ellabache-dashboard/
├── CLAUDE.md
├── Dockerfile                   # multi-stage: build React, then FastAPI serves it
├── .env.example                 # setting names only, never real values
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py              # creates app, registers routers, serves React files
│   │   ├── config.py            # settings: project ID, cache times, byte limit
│   │   ├── cache.py             # one small TTL cache helper
│   │   ├── clients/             # the ONLY place each outside system is called
│   │   │   ├── bigquery.py      #   parameterised, date-filtered, byte-limited
│   │   │   ├── ga4.py           #   GA4 Data API
│   │   │   ├── activecampaign.py#   ActiveCampaign API
│   │   │   └── shopify.py       #   Shopify API (only if live data needed)
│   │   ├── queries/             # app SQL (.sql files with @parameters), one folder per page
│   │   ├── routers/             # one file per page: products.py, filters.py ...
│   │   ├── services/            # per-page logic: pick the source, shape the result
│   │   └── schemas/             # shape of each API response
│   └── tests/
├── frontend/
│   ├── package.json
│   └── src/
│       ├── main.jsx, App.jsx    # start the app; layout + routes
│       ├── api/                 # the ONLY place that calls /api
│       ├── pages/               # one folder per page (ProductsPage/, TreatmentsPage/ ...)
│       ├── components/          # KpiCard, DataTable, ChartCard, FilterBar
│       ├── hooks/               # useFilters, useDateRange
│       ├── utils/               # formatters: money, percent, dates
│       └── theme/               # the only place colours, fonts, spacing are defined
├── sql/
│   ├── views/                   # one .sql file per view
│   └── checks/                  # queries that prove a number is right
└── docs/                        # metrics.md, decisions.md
```

**Request flow (each layer talks only to the next):** React page → function in `frontend/src/api/` → router → service → client → BigQuery view or API.
A page never calls BigQuery or an API. A router never contains SQL. React never contains a metric formula.

### Conventions
- **One job per file.** Split any file over ~200 lines or doing two things.
- **Name by what it is:** `get_monthly_conversion()`, `KpiCard`, `useDateRange`.
- **No copy-paste between pages.** Shared code goes in `components/`, `hooks/` or `utils/`.
- **Cache times** (in `config.py`): live GA4 / ActiveCampaign / today's data 5–15 min; closed past months 6–24 h.
- **Errors:** API returns a clear message and status code. The page shows a friendly error and a retry button, never raw errors or stack traces. If an outside API is down or rate-limited, show the last cached value labelled "may be out of date".
- **Python:** type hints, Pydantic response models, Ruff, no business logic in routers, parameterised queries only (never build SQL from user input).
- **React:** functional components, data via TanStack Query (never fetch inside components), no hard-coded colours (use theme tokens). Write simple, readable code with short files and clear names, and put a one-line comment above anything non-obvious. The owner is not experienced with JavaScript or TypeScript: explain any new concept in one or two plain sentences when you introduce it.
- **SQL:** snake_case, explicit columns, a comment above each metric stating its definition, always date-filtered.
- **Git:** small branches, conventional commits (`feat:`, `fix:`, `docs:`), PR text says what changed and how numbers were verified.
- **Tests:** unit-test metric logic and API schemas, one end-to-end test per page, keep golden numbers (section 4) as regression checks.

---

## 7. UI rules

> **Current style (owner's choice, 1 Dec 2026): iPhone-style glassmorphism. It replaces the Polaris/Shopify look described below
> wherever they conflict.** A calm, still navy background in the latest iOS style (Ella Baché navy only: bright cool base with soft navy glows; deep brand navy in dark mode; never animated; `--eb-page-bg` on a fixed, blurred `body::before` + fine matte grain); every layout
> panel is strong Liquid Glass (`.card-surface`, `.glass`: translucent + blur + diagonal sheen `--eb-glass-sheen`, bright top specular line, soft bottom rim, inner glow), 20px corners; tables stay nearly solid
> (`.table-surface`); inputs stay solid; menus and popovers use the iOS thick material (`.ios-popover`, 85% + blur) and are drawn at page level (portals) so the blur works; hero blocks are tinted navy glass. Controls are iOS pills
> (`theme/buttons.css`): frosted secondary buttons, solid navy primary, segmented control = soft track + white selected pill,
> filter pills tinted when active; the sidebar is a floating rounded glass pane (12px gap, 24px corners, `.sidebar-surface`): uppercase group labels, 40px rounded rows, current page = minimal soft tint, no shadow (owner's choice 4 Dec 2026): light mode navy 8% tint with navy semibold text/icon, dark mode faint smoky-white tint (white 10%) with white text/icon; each menu icon sits in a liquid-glass `.ios-icon` tile like the tag and score-card icons, the wordmark is centred, "EB" monogram as a navy squircle on the icon rail, no user row (removed 4 Dec 2026; the sidebar ends with the Collapse button) (owner's choice 9 Dec 2026). **Phones and tablets (< lg): no top tabs**; a slim sticky glass bar with a menu button (left) and the centred logo opens the same sidebar as a drawer from the left (`MenuDrawer` in `Layout.jsx`, `data-sidebar="drawer"` turns on the `wide:` variant, `.drawer` slide in `motion.css`; closes on X, tap outside, Escape or picking a page). The top bar is a floating rounded glass bar (`sticky top-3`, 20px corners) with an Apple-style icon tile in the breadcrumb. Motion (`theme/motion.css`): `--eb-ease-ios` for
> hovers/fades, `--eb-spring` for press-release (scale 0.95 while held), popups use `.pop` + `usePresence` (spring open, fade
> out). Everything falls back to solid with reduced transparency / more contrast, and motion stops with reduced motion.
>
> **Plain-English metric names (owner's choice, 2 Dec 2026)**, used on the sales pages and for new pages: Total sales, Orders,
> Average order value, Total customers, New customers, Returning customers, New / Returning customer sales (business terms, owner's choice 4 Dec 2026);
> Products: Product sales, Orders with products; Treatments: Treatment sales, Completed bookings (= paid salon visits with a treatment; renamed 4 Dec 2026 from "Salon visits with treatments", Looker's "Total Bookings"; cancellations / no-shows not included); tables: Sales, Orders,
> Units sold. Channel names (owner's choice, 4 Dec 2026), the same on every page: **Salons** and **Shopify**
(not "online", "Shopify (online)" or "Sold in salons"); only the hover popups say "Shopify (online)" to explain it. Score-card icons sit in Apple-style icon tiles (`.ios-icon`, white symbol), the tile colour says what the number is about (owner 9 Dec 2026: fixed meanings; set `tone` on each card config, `KpiCard` writes `data-tone`, rules in `glass.css`, colours `--eb-kpi-*` in `tokens.css`): blue `sales` (money), violet `customers`, orange `orders` (orders, bookings, answers, units), pink `loyalty` (lifespan, orders per customer, bought once), teal `rate` (averages, shares, NPS), indigo = no tone; never plain green/red, which mean good/bad. On phones the filter pills are one row you swipe sideways (fading at the right edge) under the date button, and score cards use 10px gaps / 12px padding. No "Data is complete to…" note
> (the period chip already shows the dates).

**Style: modern, calm SaaS dashboard in Ella Baché navy** (owner's choice, 25 Nov 2026: "not too colourful").
Brand navy `#001C3A` and the official wordmark come from ellabache.com.au (`components/BrandLogo.jsx`, also
`public/ellabache-logo.svg`; it uses `currentColor`). Soft grey page, white cards (`card-surface`: hairline edge,
soft shadow, 16px corners), navy hero blocks, **minimal** (owner's choice, 25 Nov 2026: no icon tiles, glows or decorative washes;
small plain icons only beside KPI labels and in tags), and **meta tags** (`Tag` / `TagList` pills for period, scope, source) instead of long grey "a · b · c"
caption lines. Use colour sparingly: navy for brand and data, green/red only for good/bad changes.
Change colours only in `frontend/src/theme/tokens.css`.

**Light and dark mode** (both required on every page). The switch is in each page header; the choice is
saved in the browser, and the first visit follows the computer's setting. Palettes are CSS variables
(`--eb-*`) in `tokens.css`, mapped to Tailwind names (`bg-card`, `text-heading`, `shadow-card` …), so
components never mention a theme: use the token classes and both modes work.

| Token | Light | Dark |
|---|---|---|
| page / card / raised | `#F1F2F4` / `#FFFFFF` / `#F6F7F9` (cool greys, Polaris lightness) | `#0A0E14` / `#121821` / `#19212C` |
| hairline / strong line | `#E3E5E9` / `#CDD1D8` | `#232C38` / `#34404F` |
| heading / body / subtle text | `#0F1B2D` (navy-black) / `#424A57` / `#5D6675` | `#F2F5F9` / `#C2CAD5` / `#8A95A5` |
| accent → accent-2 (bars, links, focus, tile icons, selected period) | `#001C3A` → `#0D3461` (true brand navy) | `#7FA8DA` → `#5B93D6` |
| hero Total / Products (white text) | `#001C3A`→`#062A52` / `#1B4470`→`#2B5A8A` | `#0B2240`→`#12345E` / `#17375C`→`#224A76` |
| positive / negative (change chips only) | `#0A8A4A` / `#D92D20` | `#34C37A` / `#F2544B` |
| sidebar / selected row | `#EBEDF0` / white key, navy text | `#0D1219` / `#1F2733` key, white text |

Text on accent fills uses `--eb-btn-primary-ink` (white in light mode, navy in dark mode) so it stays readable.
Each status colour has a tint (`*-subtle`) and a readable text-on-tint (`*-ink`), chosen per mode to pass 4.5:1.
Chart categorical series, fixed order, validated with the dataviz skill's checker (all checks pass):
light `#245C99, #E4720B, #0F9A6C, #9B45E6, #E0427E, #7D8F12`; dark `#5B93D6, #D0731F, #26A077, #A774F0, #E05A8B, #86992B`.
One-series charts use series 1 only (an accent gradient on one-series bars is fine); "Others" / unknown buckets use `--eb-chart-muted` (grey).
Charts read colours from the live CSS variables (`theme/chartColors.js`) and redraw when the theme changes.
Fonts (owner's choice, 2 Dec 2026, iOS look): **Apple SF Pro** (system font on Mac/iPhone/iPad, nothing downloaded) with **Inter Variable**
(bundled, optical sizing, no stylistic alternates) as the fallback everywhere else; `.font-display` = SF Pro Display / Inter display cut
for titles and big numbers. Plus Jakarta Sans was removed.
Big standalone numbers bold/extrabold with tight tracking and proportional digits; tabular digits only in
tables. Icons: `lucide-react`.

- Sidebar (minimal, Shopify admin style, owner's choice 25 Nov 2026): light cool-grey panel `#EBEDF0` (`#0D1219` in dark mode) with a hairline edge; navy Ella Baché wordmark (white in dark mode) + small "ANALYTICS" label, or a navy "EB" tile on the icon rail; quiet sentence-case group labels; rows `.nav-item` are flat until hovered, unbuilt pages dimmed ("coming soon" only in the tooltip); **current page `.is-current` = white key with the Polaris card bevel and navy text/icon** (dark mode: raised dark key, white text); 1px inset press. Collapse button at the bottom (no user row). Colours: `--eb-sidebar-*` tokens. Full width (256px) from `xl` with Collapse / Expand (saved as `eb-sidebar`); icon rail (76px) on laptops; phones get the menu drawer (see above). Inside the sidebar use the `wide:` variant (`index.css`) instead of `xl:`.
- Page top: a **sticky, frosted top bar** (breadcrumb "Section › Page" on the left; theme switch on the right; no other buttons there (the glass-blur picker was removed 2 Dec 2026; blur is fixed at `--eb-blur: 26px`)), then the big title (44px, Plus Jakarta Sans extrabold) + one-sentence subtitle + `PeriodSummary` (owner's choice, 27 Nov 2026: one white chip "[calendar] 1–26 Nov 2026 [To date] | vs 1–26 Nov 2025", then a quiet green-dot "Updated today, 10:21 am"; pass it to `PageHeader` as `meta`) → filter toolbar → sections. No icon tile next to the title.
- Change rates (owner's choice, 2 Dec 2026, iOS Stocks style): no background, a small filled ▲ / ▼ and the rate in green / red, then "vs 25,791 last year" (`ChangeChip`); on navy hero blocks use `--eb-hero-up` / `--eb-hero-down`.
- Filter toolbar (owner's choice, 8 Dec 2026, Shopify style): one glass row: date button ("[calendar] Last 30 days ⌄", or the dates when no quick choice matches) | hairline | one filter pill per filter (`MultiSelect`, `.pill`: dashed "+ State ⌄" when empty, "State: NSW +1 ⌄ ×" when active) | "× Clear all" when a filter is on. The date button opens `DateRangePicker` (portal, `.ios-popover`): quick choices on the left (Today … Last fiscal year, `utils/dates.js datePresets`; a drop-down on phones; "Last 7 / 30 / 90 days" end **yesterday** because today's data is still syncing, owner 9 Dec 2026), Start / End date fields, two months (`CalendarMonth`, Monday first, one month on phones, opens with the end date's month on the right), click the first then the last day, nothing changes until Apply; days after today are disabled. Data notes from the API (`NoteList`) sit directly under the filter card. **Every page opens on Last 30 days** (to yesterday) by default (`useFilters`, owner 9 Dec 2026); month charts (Trends, Salons, NPS) also draw part months as hollow points, compared with the same days last year.
- Sections start with `SectionTitle`: bold title + one plain sentence + `tags` (scope, exclusions, source such as `SOURCE_TAG` = BigQuery). Tags are quiet grey text with a small icon (no box); only `tone: 'accent'` (the page period) is a soft pill. Chart panels (`ChartCard`) take `tags` the same way; put the period in a tag, not in a caption. No icon tiles.
- KPI sections: `HeroMetric` (navy block, 4 of 12 columns: label, headline value, change chip, this-year vs last-year bars, AOV in a see-through tile) beside a `KpiGrid` of separate `KpiCard`s (8 columns, 16px gaps). Each card: small plain icon + label (full width, reserves two lines), value, then the change chip "↘ −4.2% from 24,674" underneath. Never put the chip beside the label (it squeezes the label).
- Ranked categories: `BarList` (HTML, not canvas): each row is label + value + share on one line with a slim 6px navy bar underneath (no rank badges; the order shows rank); breakdown panels end with a "Total product revenue" line pinned to the card bottom, so cards in a row line up; "Others" / unknown rows in grey. Use ECharts only for real charts (trends → line; ordered categories such as gift card values → columns).
- ECharts: always through `components/EChart.jsx` (grid / axis lines use `--eb-chart-grid`, stronger than hairlines so they show on glass, and value axes get grid lines by default, owner 11 Dec 2026; loads only the parts used, SVG renderer, follows light/dark, resizes with its panel, `tooltipStyle(colors)` from `theme/chartColors.js` for themed tooltips); load chart components with `React.lazy` so ECharts downloads separately. Pass `buildOption(colors)` wrapped in `useCallback`. One-series charts use `colors.series[0]`; 4px rounded bar tops; axis money without decimals ($80K); add an `sr-only` list of the values.
- Table money: whole dollars (`$98,000`), no cents.
- Tables: `DataTable` inside a `flush` `ChartCard`: small uppercase header row on soft grey, divider lines, plain rank numbers (top 3 bold; only when sorted by the main measure), first column medium weight, `bar: true` on the main measure, `sortable` headers (sort is done by the backend from a whitelist), a `SearchInput` in the card's `actions` (debounced, backend search), "1–15 of N items" + Previous / Next.
- Filters live in the page address (`?start_date=…&state=NSW`), so any view can be bookmarked or shared.
- Panels: `card-surface` = Polaris card (white, 12px `rounded-card`, bevel shadow `--eb-card-shadow`, **no border**); add `card-hover` for cards that rise on hover.
- **Controls follow Shopify Polaris** (owner's choice, 25 Nov 2026; values copied from polaris-react `Button` / `FilterPill` and polaris-tokens `shadow.ts`, styles in `theme/buttons.css`, colours in `tokens.css`). Buttons: always `components/Button.jsx`: `primary` = navy with Polaris' top-light gradient (light key in dark mode), `secondary` = white with the Polaris bevel, `ghost` = Polaris tertiary; `md` 28px / `sm` 24px, 8px corners, 12px semibold text; `icon` for square icon buttons (with `aria-label`). **Pressing works like Polaris: no movement, the bevel flips to a soft 1px inset shadow** (half Polaris' depth, owner's choice) so the button looks gently pushed in. **Selected state** (`.is-pressed`, e.g. the active period) is filled with the brand colour: navy in light mode, white in dark mode; a plain click on an unselected button only greys briefly. Other classes: `.btn-group` (segmented, `.is-pressed`), `.pill` (filter pill), `.field` (text input: 1px `--eb-input-border`, 8px corners, navy focus outline), `.nav-item` / `.is-current` (sidebar rows: hover tint, current page bevel, inset on press).
- **Motion** (`theme/motion.css`, all off when the user prefers reduced motion): blocks slide up in turn on load (`Reveal step={n}`, 60 ms apart; **never fade opacity on a block that holds glass panels**: Chrome then shows empty glass boxes; content fades via `.data-in`); loading panels show a **skeleton** in their own shape (owner's choice, 4 Dec 2026, not spinners): `components/Skeleton.jsx` (`KpiSectionSkeleton`, `ChannelSplitSkeleton`, `BarListSkeleton`, `TableSkeleton`, generic `ChartSkeleton` via `LoadingBlock`), passed to `ChartCard` as `skeleton`; shimmer in `motion.css` (`.skeleton`), static with reduced motion; bars grow from zero (`bar-grow`); hero blocks rise 2px on hover (`hover-lift`); KPI cards rise with a deeper shadow (`card-hover`); menu icons nudge right; bar-list rows deepen on hover; chips lift 1px. Use `animation-fill-mode: backwards` (never `both`), or finished animations trap dropdowns under the next block.
- Responsive grid (the sidebar takes 240px from `lg`, so content is narrower than the viewport). Check every page at 1440, 1024 and 390 px with `node e2e/screenshots.mjs <dir> "1440,1024,390"`, which also flags sideways overflow:
  - `xl` (≥1280): hero 4/12 beside KPI grid 8/12 (3 columns); 3 chart panels in a row.
  - `md`–`lg`: hero full width with its two halves side by side; KPI grid 3 columns; charts 2 columns, last panel spans both.
  - phone: glass bar with menu button + centred logo (sidebar as a left drawer), period switch 2×2, KPI grid 2 columns, everything else stacked; tables scroll sideways inside their panel (names never wrap).
- Shared building blocks (reuse on every page): `Layout`, `PageHeader`, `SectionTitle`, `FilterBar`/`MultiSelect`, `HeroMetric`, `KpiGrid`/`KpiCard`, `ChangeChip`, `ChartCard`, `BarList`, `DataTable`, `SearchInput`, `Button`, `Reveal`, `StateViews`, `DataUpdated`; tones via `theme/tones.js`.
- **Metric explanations** (owner's choice, 26 Nov 2026): every KPI label is an `InfoLabel` (faint dotted underline; hover / tap / focus shows a plain sentence, an "E.g." and a caveat). Wording lives in one file per page (`pages/<Page>/metricHelp.js`), matches `docs/metrics.md`, and is written as one short plain-word line "Name = a + b + c" (owner's choice, 4 Dec 2026; no SQL or column names), plus an optional one-line "E.g." and "Note". Keep on-page captions short: the explanation goes in the popover, not under the title.
- Every page: filters → KPI cards → charts → table.
- **Compact density** (owner's choice, 4 Dec 2026: "pages look a little big"): page title 30/36px, section titles
  18/20px, 40px between sections (`space-y-10`), KPI values 20/24px in `p-3.5 sm:p-4` cards (12px gaps), hero
  number 36/44px, chart panels `px-5 pt-4 pb-5` with 15px titles, line charts 220px, table and list text 13px
  with 10px row padding, bar-list rows 10px apart with 4px bars. Skeletons match these sizes.
- **Say each fact once** (owner's choice, 4 Dec 2026, "page looked cluttered"): the period only in the capsule under the
  title (no date chips on panels), no tag that repeats the section's note. Chart and table sections keep the source tag
  (`SOURCE_TAG`, database icon + "BigQuery"; owner's choice, no footer line). Panel extras go in the panel subtitle ("Top 10 by sales").
  Products order: Total sales → Product sales → Sales by channel (product sales | gift cards sold, Salons vs Shopify,
  side by side) → Product sales breakdown → Product performance. Treatments has **no Total sales section** (it lives
  on Products); a line "Treatments = 66% of total sales" (API `share_of_total`) sits under its title instead. Treatments order:
  Treatment sales → Retail and new customers (Product add-on rate | First treatments of new customers) → breakdown → table.
- KPI card: label, large value, "vs last year" chip with arrow **and** colour (never colour alone).
- Bars start at zero. Do not truncate a line chart's axis unless it is labelled.
- Title every chart with scope + period + source (e.g. "Online booking conversion rate — booking widget, GA4 — Jul 2026 onward; Nov = month to date").
- Browser tab: navy "EB" favicon (`public/favicon.svg`), `theme-color` #001C3A; text selection uses the navy tint.
- Mark partial months "to date". Show "Data updated …" on every page.
- Number format: `$2.27M`, `22.2K`, `13.7%`, Australian locale, tabular figures, right-aligned.
- Accessibility: text contrast ≥ 4.5:1, visible focus ring, charts readable in greyscale.
- Chart choice: trend → line; compare categories → bar; share of total only with ≤5 parts; no pie or gauge for a single rate.
- Every page needs loading, empty and error states.

---

## 8. Pages to migrate (from Looker Studio), in build order

| # | Page | Likely source |
|---|---|---|
| 1 | Customer Sales – Products (pilot; build first) | `customer_transactions` |
| 2 | Customer Sales – Treatments | `customer_transactions` |
| 3 | Trends | `customer_counts_monthly`, sales |
| 4 | Salons Data Year on Year | `retool_reporting.salons_data_yoy` |
| 5 | Customer Sales – Lifetime Value | `sv_customer` |
| 6 | Ecommerce Channels | GA4 API + Shopify |
| 7 | SOURCES (maybe merge with 6) | GA4 API |
| 8 | NPS Over Time | `raw.stamped_nps*` |
| 9 | Gift Products Performance | gift product tables/views |

Pages 6 and 7 must use the GA4 Data API (or `events_intraday_*`), never the stale channel tables.
The Products page has 8 global filters (date, product category, gift card, uniform, state, salon, active salon, data source), ~17 KPI cards with year-on-year change, a ranked table and bar charts by product / state / salon. [ASK] which pages are still used before building.

---

## 9. Playbooks (follow these steps)

**A. Answer a data question**
1. Identify the table(s); call `get_table_info`.
2. Write a date-filtered query selecting only needed columns; dry-run if large.
3. Run with `execute_sql_readonly`.
4. Check the result against section 5 quirks and a second source if one exists.
5. Report: number, table, filters, date range, caveats, and (for marketing) what changed, the likely reason with your confidence, and one action to test.

**B. Add or change a metric**
1. Write the definition in section 4 / `docs/metrics.md`.
2. Implement it once (SQL view in `sql/views/`, or one service function).
3. Add a golden-number test and a `sql/checks/` query.
4. Compare with the existing Looker page or source for one full month.

**C. Add a dashboard page**
1. Copy the Products page pattern: client function or SQL view → service → router → `api/` function → page folder.
2. Use the shared `FilterBar`, `KpiCard`, `DataTable`, `ChartCard`.
3. Add cache, loading, empty and error states, and the "Data updated" label.
4. Done when: numbers match the source for one full month, tests pass, bytes scanned checked, accessible, reviewed.

**D. Report to the marketing team**
Give what changed, why it likely changed (state your confidence), and one action to test. Report correlations as correlations, flag small samples, never show a partial month as full. Useful questions: which products and treatments drive repeat purchase; where bookings drop off (Book now → salon → service → time → success); which channels bring high-value customers; which `customer_segment` groups are lapsing; whether the Single View → ActiveCampaign sync keeps lists current.

---

## 10. Security

- Aggregate by default. Show customer-level lists only to authorised users and only where a page needs them.
- Service accounts get least privilege (BigQuery Data Viewer + Job User on needed datasets only).
- Third-party tokens (ActiveCampaign, Shopify, GA4 service account) are read-only and kept in Secret Manager.
- Keep a BigQuery budget alert on the project.

---

## 11. Open decisions and unconfirmed items (record answers in `docs/decisions.md`)

1. ActiveCampaign is read live (decided). [ASK] which numbers are needed, given its rate limits.
2. [ASK] which pages are dropped or merged.
3. [ASK] who signs in, and whether per-salon access is needed.
4. [ASK] official brand colours and logo.
5. [ASK] when GA4 API and BigQuery numbers differ, which is the official figure.
6. [ASK] GA4 property time zone.
7. [ASK] how live salon data reaches BigQuery (the legacy `raw.shortcuts_*` tables are stale).

Risks: metric disagreement between sources, scope creep, one-person knowledge, BigQuery cost from unfiltered queries, API rate limits (GA4, ActiveCampaign, Shopify).

---

## 12. Commands (verified 25 Nov 2026)

```
backend (in backend/):
  run:       uv run fastapi dev app/main.py          (API docs at http://localhost:8000/docs)
  tests:     uv run pytest                           (unit tests, fake BigQuery, free)
  golden:    RUN_INTEGRATION=1 uv run pytest -m integration   (real BigQuery, October 2026, ~5 GB)
  lint:      uv run ruff check .  |  uv run ruff format .
frontend (in frontend/):
  run:       npm run dev        (http://localhost:5173, proxies /api to :8000)
  tests:     npm test           (Vitest unit tests)
  e2e:       npm run test:e2e   (Playwright, needs both servers running; real data)
  review:    npm run screenshots -- <dir> "1440,1024,390" light,dark
  lint/build: npm run lint  |  npm run build
container (repo root, Docker Desktop running):
  build:     docker build -t ellabache-dashboard .   (not yet test-built: Docker daemon was off)
deploy:      gcloud run deploy ellabache-dashboard --source . --region australia-southeast1   (owner approval first)
```



######
https://demos.pixinvent.com/vuexy-html-admin-template/html/vertical-menu-template-dark/