# Metric definitions

Each metric is defined once (SQL view in `sql/views/` or one backend service function).
Keep this file in sync with section 4 of CLAUDE.md.

## Products page — "National > Total" KPIs

Source: `retool_reporting.customer_transactions`.
Base filter (matches the Looker Studio report, confirmed by the owner 24 Nov 2026):
`is_revenue = 1` AND `item_type` NOT IN ('Account', 'Shipping').
No `transaction_status` filter (Looker keeps Completed, Pending, Refunded, Partially Refunded, Cancelled).
Gift cards: salon gift-card sales are `is_revenue = 0`, so they are left out; **Shopify gift-card sales are
`is_revenue = 1`, so they are included** (verified 26 Nov 2026: Oct 2026 Shopify gift cards = $50,900, 350
transactions). The page tag says "Excl. salon gift cards", not "Excl. gift cards".

Name on the page (owner's choice, 4 Dec 2026: business terms) and the Looker name it replaces.
SQL: `backend/app/queries/sales/kpis.sql`; derived values (AOV, New customers):
`backend/app/services/metrics.py`.

| On the page (Looker name) | Definition |
|---|---|
| Total sales (Total Revenue) | `SUM(item_amount)` |
| Orders (Total Transactions) | `COUNT(DISTINCT transaction_id)` |
| Average order value (AOV) | Total sales ÷ Orders |
| Total customers (Customer Count) | `COUNT(DISTINCT customer_identifier)` |
| New customer sales (New Customer Revenue) | `SUM(item_amount)` where `customer_type = 'New Customer'` |
| Returning customer sales (Returning Customer Revenue) | `SUM(item_amount)` where `customer_type = 'Returning Customer'` |
| Returning customers (Returning Customers) | `COUNT(DISTINCT customer_identifier)` where `customer_type = 'Returning Customer'` |
| New customers (New Customers) | **Total customers − Returning customers** (a customer with both New and Returning rows in the period counts as Returning). Counting distinct `'New Customer'` rows directly over-counts |
| vs last year | Same calendar dates one year earlier, same filters; both periods stop at the last day every source has complete data (`services/periods.py`) |

## Products page — "National > Products" KPIs

Base filter (reverse-engineered from Looker, verified 24 Nov 2026): `item_type = 'Product'` only.
**No `is_revenue` filter and no gift-card filter**, so salon gift-card sales (stored by Shortcuts as
`item_type = 'Product'`, `is_revenue = 0`) are included. Same formulas as the Total section.

| On the page (Looker name) | Definition |
|---|---|
| Product sales (Product Revenue) | `SUM(item_amount)` where `item_type = 'Product'` = salon products + Shopify products + gift cards sold (Shopify + salon) |
| Orders with products (Product Transactions) | `COUNT(DISTINCT transaction_id)` where `item_type = 'Product'` |
| Average product order value (AOV - Products) | Product sales ÷ Orders with products |
| Total / New / Returning customers, New / Returning customer sales | As in the Total section, restricted to `item_type = 'Product'` |
| Product sales: Salons vs Shopify (panel under the cards, since 4 Dec 2026) | Same rows, split by channel: `data_source = 'Shopify'` → Shopify (online), Shortcuts Enterprise / POS → Salons; sales + orders, vs last year (`queries/sales/channel_split.sql`, scope `products`). Verified in BigQuery 4 Dec 2026: Oct 2026 Salons $779,211.67 / 6,578 orders, Shopify $313,519.82 / 1,823 (orders add up to Orders with products, 8,401); Oct 2025 Salons $894,166.03 / 7,609, Shopify $340,868.66 / 2,076 |

Verified (Data Source = Shortcuts Enterprise + Shortcuts POS, 1–24 Nov 2026): Product Revenue
$596,216.13 (Looker $596.22K) · Transactions 4,946 (5K) · AOV $120.55 ($120.55) · Customers 4,172 (4K)
· New 981 (981) · Returning 3,191 (3K) · New Cust Rev $128,974.08 ($128.97K) · Returning Cust Rev
$467,242.05 ($467.24K). Of the $596.2K, $98.3K is gift cards (`is_gift_card` <> 'Not Gift Card').

## Treatments — Total treatment revenue

Looker filter: `item_type = 'Service'` (its "exclude Shipping" is redundant: Shipping rows are never Service).
Definition: `SUM(item_amount)` where `item_type = 'Service'`. Sources: Shortcuts Enterprise + Shortcuts POS;
Typeform rows are also `Service` but always $0 and `is_revenue = 0` (booking-form entries) — they add
nothing to revenue but would inflate transaction counts, so exclude them (`is_revenue = 1`) when counting.

Verified 24 Nov 2026: 1–23 Nov 2026 = $1,369,272.36 (Looker $1.37M); Enterprise $1,127,800.47 + POS
$241,471.89. Same dates 2025: $1,486,106.86 (−7.9%). No salon rows for 24 Nov 2026 yet (salon data lags ~1 day).

## Treatments page (built 27 Nov 2026)

Since 4 Dec 2026 (owner's choice) the page has **no "Total sales" section** (it is on Products, and a
treatment-category filter would shrink it). Instead a line under the title: "Treatments = 66% of total sales".

| Metric | Definition | Implemented in |
|---|---|---|
| Product add-on rate (panel, since 4 Dec 2026) | Treatment visits (distinct `transaction_id` with `item_type = 'Service' AND is_revenue = 1`) that also have a retail product row (`item_type = 'Product' AND is_gift_card = 'Not Gift Card'`) ÷ treatment visits; vs same dates last year. By category: the 10 busiest categories with ≥ 100 visits, sorted by rate, "(No category)" last. The product check ignores the treatment-category filter. Verified 4 Dec 2026: Oct 2026 = 3,002 ÷ 23,921 = 12.55% (Oct 2025: 3,298 ÷ 26,295 = 12.54%); Facial Treatment 31.5% (590 / 1,872), Skin Diagnosis 38.2%, WaxingFor Her 10.2% (684 / 6,683) | `queries/treatments/add_on_rate.sql`, `services/treatments_add_on.py` |
| First treatments of new customers (panel, since 4 Dec 2026) | Distinct `customer_identifier` with `customer_type = 'New Customer'` and a `Service` / `is_revenue = 1` row, **email/phone only** (`customer_email_phone` not blank, quirk 10), per `item_name`, top 10; share = ÷ all such customers (can add up to > 100%: several treatments on the first visit). Verified 4 Dec 2026, Oct 2026: 1,444 customers; Spray Tan 126, Advanced Skin Diagnosis - Complimentary 108, Our Signature Experience Facial 84 | `queries/treatments/new_customer_treatments.sql`, `services/treatments_new_customers.py` |
| Share of total sales | Treatment sales ÷ Total sales (Total = `is_revenue = 1`, no account/shipping), same filters, vs same dates last year. Hidden when a treatment category is chosen. Verified 4 Dec 2026: Oct 2026 = $1,982,205.84 ÷ $2,982,240.19 = 66.5% (Oct 2025: 64.9%) | `services/sales_kpis.py` (`share_of_total`) |
| Treatments section | `item_type = 'Service' AND is_revenue = 1`; same formulas as Products (revenue, distinct transactions = "Treatment visits", customers, new = customers − returning) | `backend/app/services/sales_sections.py` + `queries/sales/kpis.sql` |
| Total section | **Same rule as the Products page** (`is_revenue = 1`, no Account/Shipping). Looker's page 2 Total showed different numbers ($2.30M / 27K vs page 1's $2.27M / 22.2K) with an unknown rule; the dashboard uses one Total everywhere [ASK owner if page 2's own Total is needed] | same |
| Treatment table / breakdowns | One row per `item_name` / top 10 by category, state, salon, same scope | `queries/sales/items_table.sql`, `breakdown.sql` |

Verified 1–23 Nov 2026 (check: `sql/checks/treatments_kpis.sql`): revenue $1,368,621.46 · visits 16,937 (Looker 16,941)
· customers 14,984 · new 1,007 · new customer revenue $95,472.54. Including the 52 Typeform rows would give 16,989 visits,
so Looker leaves them out too.

## Trends page (built 27 Nov 2026; rebuilt from the sales data 8 Dec 2026)

Source since 8 Dec 2026 (owner's choice): `retool_reporting.customer_transactions`, like every other page
(`queries/trends/monthly.sql`, `services/trends.py`). It replaced `retool_reporting.customer_counts_monthly`.

**Why:** the old table's "Shortcuts ERP" (salons) = **Shortcuts Enterprise only**; it left out the ~9 Shortcuts POS
salons. Nov 2026: old salons 19,716 = exactly the Enterprise customers; with POS 22,726 (= Salons page). Online was right.

| Metric | Definition |
|---|---|
| Channels | online = `Shopify`; salons = `Shortcuts Enterprise` + `Shortcuts POS`; all = both. `Typeform` rows (booking forms, not purchases; Nov 2026: 64 customers) left out |
| Customers | Distinct `customer_identifier` who bought in the channel that month |
| New to this channel | Their **first-ever purchase in that channel** (full history, ~0.9 GB per query, cached) was that month; for "all" = first purchase anywhere |
| New (with email/phone) | The same, only customers with `customer_email_phone` (quirk 10) |
| Returning | Customers − new |
| Month in progress | Compared with the **same days last year** (e.g. 1–7 Dec 2026 vs 1–7 Dec 2025), never the full month |
| Dates and filters (9 Dec 2026) | Any dates (date picker, up to 10 years; opens on the last 12 full months) vs the same dates last year; each month is cut to the dates, so a part month is compared with the same days. **Salon** and **Data source** filters only choose *who is counted*; "new" still means first purchase in the channel at any salon / system (a customer new to one salon but known at another is returning) |

Verified 8 Dec 2026 (golden test): Online Oct 2026 1,764 customers / 528 new and Nov 2026 3,472 / 1,027 (= old table);
Salons Oct 2026 22,925 vs 25,441 last year and Nov 22,726 vs 25,245 (= Salons page and the old Looker Salons chart; every
2026 month matches it within 1–2 customers of late data). Salons new Oct 2026 3,166 (new to salons) vs 2,611 on the
Salons page (new to Ella Baché): different definitions, both explained on the pages.
Verified 9 Dec 2026 (golden test): Data source = Shortcuts Enterprise only, Oct 2026 salons = 19,865 = the old table's
"Shortcuts ERP" exactly (Sep 20,378, Nov 19,716 also equal).

`cost` column of the old table (probably total marketing spend; Looker's "CCA" chart) is no longer read. **[ASK]** if it
is needed, where it comes from.

"New" on Trends ≠ "new" on Products/Treatments (new to Ella Baché anywhere). The page says so in the note and hover help.

## How "new customer" is decided (checked in BigQuery 26 Nov 2026)

`customer_type` is computed upstream (not by this app or Looker; both just read it):
- A row is `New Customer` exactly when `DATE(purchase_date) = DATE(first_transaction_date)`, otherwise
  `Returning Customer` (Oct 2026: 7,916 / 7,916 New rows on the first date; 84,766 / 84,766 Returning rows after it).
- The first date is across all channels: no customer tagged New in Oct 2026 had bought earlier in any source.
- Same first day online and in a salon: tagged New in both (8 customers, Jan 2025 – Nov 2026; all New in both).
- Customer key = `customer_email_phone` (email/phone match), **except** salon customers with no email or
  phone (Oct 2026: 1,471 of 7,916 New rows): they get another key, so they cannot be matched to online
  purchases and may be counted as new more than once.
- Dashboard card "New customers" = customers − returning customers in the period, so someone whose first
  visit and a later visit both fall in the period counts as returning (same as Looker).

## Salons year on year page (built 4 Dec 2026)

Built from `customer_transactions` with the rules below (which reproduce `salons_data_yoy` exactly),
**not** from `salons_data_yoy` itself: that table is monthly only, mixes summary rows into the salon rows
(`* * All Salons`, `* All Active Salons`, `* All Inactive Salons`; summing all rows triples the count),
and compares the month in progress with the **full** month last year (fake drop; hard rule 7).
The page uses any date range, the same dates last year, stopped at the last complete salon day.

| Metric | Definition | Implemented in |
|---|---|---|
| Total customers | Distinct `customer_identifier`, `data_source` IN (Shortcuts Enterprise, Shortcuts POS), no other row filter; over the whole range (a person visiting in 3 months counts once) | `queries/salons/summary.sql` |
| Returning customers | Distinct customers with a `Returning Customer` row | same |
| New customers | Total − returning (Looker rule) | `services/salons_summary.py` |
| New customers (with email/phone) | Same, for customers with `customer_email_phone` not blank (quirk 10) | same |
| Month by month chart | The months of the chosen dates, each distinct, for all / active / inactive salons (Looker's three charts), vs the same dates last year; the month in progress is not drawn (it stays in the table's month picker as "to date") | `queries/salons/monthly.sql`, `services/salons_monthly.py` |
| Table month picker | "Whole period" (each customer once over the range) or one month = the summary for that month's dates, i.e. Looker's month column | `pages/SalonsPage/months.js` + `/api/salons/summary` |

Verified 4 Dec 2026 (golden tests): Oct 2026 = 22,925 customers, 20,314 returning, 2,611 new (= `* * All Salons`
row of `salons_data_yoy`); Oct 2025 = 25,441 / 22,121 / 3,320. With email/phone: 1,635 new (Oct 2025: 2,020).
52 rows in Oct 2026 = 51 salons + "No salon recorded" (salon rows with a blank salon name, 620 customers;
included in the totals, shown last in grey without a rank, not counted as a salon).
Checked against the Looker page itself (4 Dec 2026, owner's browser): Oct 2026 All / Active / Inactive salons
and all 51 salon rows match `salons_data_yoy` exactly; Nov 2026 All Salons 22,724 vs 25,245 matches too.
Why the pages can look different: Looker's current-month column compares the days so far with the **full**
month last year (Dec 2026: 3,652 vs 31,168 = −88%), and Looker shows one column per month while this page
counts each customer once over the whole range. The page opens on **1 Jan – today** like Looker, the table has a
month picker (one month = Looker's column), and the chart has All / Active / Inactive like Looker's three charts.
Checked 4 Dec 2026: Jan–Nov 2026 All Salons customers and last year match Looker's chart exactly every month
(e.g. May 22,413 / 25,282); Active and Inactive match for Jan, May, Oct, Nov. Only December differs, on purpose:
1–3 Dec 2026 = 3,651 vs 1–3 Dec 2025 = 3,463 (Looker: vs all of Dec 2025 = 31,168).

## Salons Data Year on Year (`retool_reporting.salons_data_yoy`), checked 26 Nov 2026

Reproduced exactly from `customer_transactions` for Oct 2026 (All Salons: customers 22,919, returning
20,314, new 2,605) with: `data_source` IN ('Shortcuts Enterprise', 'Shortcuts POS'), **no other filter**
(gift cards, prepayments and other non-revenue rows included), customers = distinct `customer_identifier`,
returning = distinct customers with a 'Returning Customer' row in the month, new = customers − returning.
"Sum of individual salons" (2,608 new) is slightly above "All Salons" (2,605): a few people visit 2+ salons.

Two valid "new customers in a month" counts (Oct 2026):
| Count | Salons | Online |
|---|---|---|
| Dashboard rule: customers − returning (used by Looker and `salons_data_yoy`) | 2,605 | 403 |
| People whose first-ever purchase was in the month | 3,116 | 412 |
The 511-person gap = new in October who came back again in October (counted as returning by the dashboard rule).
New salon customers without email/phone: 974 of 2,605 (dashboard rule), 981 of 3,116 (first-purchase rule).

## New salon customers are inflated by customers without email/phone (checked 26 Nov 2026)

Rebuilt Jan 2019 – Oct 2026 from `customer_transactions` (salon sources, new = customers − returning):
all 94 months and all 5,522 salon-months match `salons_data_yoy` exactly (total 532,816). Nobody is tagged
new in two months, and no "new" customer had an earlier purchase in any source. **But:**
- Customers with no email/phone get a fresh key almost every visit (Oct 2026: 1,091 keys, 1,202 transactions,
  981 tagged new = 90%; with contact: 9.8% tagged new). Only 1.5% of no-contact "new" customers ever come back,
  vs 46.1% of those with contact (Jan 2025 – Oct 2026).
- No-contact share: 18.0% of all salon customers, 35.8% of new ones, 1.1% of returning-only ones.
- New salon customers **with email/phone only** (reliable, a minimum): Nov 2025 – Oct 2026 = 20,810
  (1,734/month) vs 25,000 the year before (−16.8%). The all-customer figure for the same months is 36,632 (3,053/month).
- December's spike is mostly no-contact customers (Dec 2025: 5,638 all vs 2,242 with contact). Salon shares differ a
  lot (Pacific Fair last 12 months: 2,628 all vs 920 with contact; Carindale 1,039 vs 998).

## Verified numbers (regression checks)

Period 1–24 Nov 2026 (month to date) vs 1–24 Nov 2025. Query: `sql/checks/products_total_kpis.sql`.
Small gaps vs Looker are from data refreshing between the screenshot and the query.

| Metric | Looker | BigQuery | YoY (BQ) | Verified on |
|---|---|---|---|---|
| Total Revenue | $2.27M | $2,273,039.61 | — | 24 Nov 2026 |
| Total Transactions | 22.2K (−13.8%) | 22,226 | −13.8% | 24 Nov 2026 |
| AOV | $102.25 (−0.0%) | $102.27 | −0.0% | 24 Nov 2026 |
| Customer Count | 18,703 (−13.8%) | 18,698 | −13.8% | 24 Nov 2026 |
| New Customer Revenue | $242.25K (−29.5%) | $242,253.98 | −29.5% | 24 Nov 2026 |
| Returning Customer Revenue | $2.03M (−11.5%) | $2,030,785.63 | −11.5% | 24 Nov 2026 |
| New Customers | 2,029 (−28.8%) | 2,027 | −28.8% | 24 Nov 2026 |
| Returning Customers | 16,674 (−11.6%) | 16,671 | −11.6% | 24 Nov 2026 |

Note (25 Nov 2026): these 1–24 Nov values were captured before 24 Nov salon sales arrived, so they
have since grown (e.g. Total Revenue for 1–24 Nov is now ~$2.40M). That is expected, not a bug.
Regression checks now use a closed month (below).

## Products page — table, gift cards

| Metric | Definition | Implemented in |
|---|---|---|
| Product table | One row per `item_name`, `item_type = 'Product'`; revenue = `SUM(item_amount)`, orders = distinct transactions, quantity = `SUM(item_qty)`. Sortable (revenue, orders, quantity, name); optional name search | `backend/app/queries/products/items_table.sql` |
| Gift cards sold (salons vs online), on the page since 4 Dec 2026 | `item_type = 'Product'`, `is_gift_card = 'Is Gift Card'`, all sources, `is_revenue` not checked; channel = Shopify → online, Shortcuts Enterprise / POS → salons; sales = `SUM(item_amount)`, orders = distinct transactions; vs same dates last year. Cards **used** to pay (`GiftCertificate`) not included. Verified in BigQuery 4 Dec 2026: Oct 2026 online $50,900 / 350 orders, salons $102,699 / 761; Oct 2025 online $54,250 / 387, salons $122,113 / 907 | `backend/app/queries/sales/channel_split.sql (scope gift_cards)` |
| Gift cards by value (not on the page since 4 Dec 2026; kept for page 9) | Shopify only, `item_type = 'Product'`, `is_gift_card = 'Is Gift Card'` (e.g. "Beauty Gift Cards - $150"), grouped by item name. **Aggregates only**, no customer details (Looker's version lists names, emails, phones) | `backend/app/queries/products/gift_cards.sql` |
| All-time Customer Count (Looker 1.9M) | **Not built.** No tested rule reproduces it: distinct `customer_identifier` ever = 1.01M, distinct `customer_email_phone` = 0.68M, distinct `customer_id` = 0.86M, identifier per source = 1.10M (checked 25 Nov 2026). [ASK] owner | — |

## Golden numbers: October 2026 (closed month) — used by `RUN_INTEGRATION=1 uv run pytest -m integration`

Verified with direct BigQuery queries on 25 Nov 2026, independent of the app code.

| Metric | Scope | Value |
|---|---|---|
| Total Revenue | Total rule, all channels | $2,982,098.37 |
| Total Transactions | Total rule | 29,606 |
| Customer Count | Total rule | 23,562 |
| Product Revenue | Products rule, salons only (Enterprise + POS) | $779,211.67 |
| Product Transactions | Products rule, salons only | 6,576 |
| Top item revenue | "Gift Certificate" / "Rejuvenating Skin Collection Xmas 2026" | $91,297.48 / $52,205.01 |
| Shopify gift cards | Gift card rule | $50,900.00 |

## Gift products page (built 8 Dec 2026)

Source: Shopify orders and line items synced into BigQuery (`raw.shopify_orders`, `raw.shopify_order_lineitems`)
+ the manual gift list `raw.gift_products` for the gift type. No Shopify API; since 10 Dec 2026 the BOGOS API (read-only) gives the offers (see below).
Days are **Sydney** days; test orders and deleted rows left out; cancelled orders kept (as on the Looker page).

| Metric | Definition | Implemented in |
|---|---|---|
| Gift line | Shopify order line priced **$0** (BOGOS adds gifts as "🎁 … (100% off)" at $0). Nov 2026: all 3,364 lines of the gift list are $0 and no other line is | `queries/gifts/gift_lines.sql` |
| Gift type | Gift list (Sample → **Bonus Mini**, GWP) → else title ("GWP" → GWP; "Sample"/"Bonus"/"Mini" → Bonus Mini) → else **Unclassified** (shown as a note). The list misses at least SKU 43800 "Bonus Firming Neck Cream" (Oct 2026, 47 units), which the title rule catches | same |
| Orders with a gift | Distinct Shopify orders with ≥ 1 gift line | `services/gifts_calc.py` |
| Gift order sales | Sum of `total_price` (paid incl. shipping and GST) of those orders, **each order once** | same |
| AOV with / without a gift, uplift | Sales ÷ orders; "without" = all Shopify orders minus gift orders; uplift = with ÷ without − 1 (correlation: gifts need a minimum spend) | same |
| Offers (BOGOS, since 10 Dec 2026) | One row per BOGOS gift offer (name + on/off from BOGOS). Orders per offer come from the order note attribute `__bogos_tracking` (ids of the BOGOS offers that applied, e.g. "236068-236069-243684"), the same as BOGOS's own report; an order with several offers counts for each. Units: each gift goes to the tagged offer whose name holds its code, leftovers to the one tagged offer without any. Gifts shown = gifts actually given. Orders with gifts but no tag = one "Gifts without a BOGOS offer tag" row; tagged ids BOGOS no longer lists get their own row. (Until 10 Dec 2026 orders were matched by the codes in offer names: wrong when an offer's gifts change but its name does not.) | `services/gifts_offers.py`, `queries/gifts/gift_lines.sql` |

Checked 8 Dec 2026, **8 Nov – 7 Dec 2026**:
- Same counting as the Looker page's source view (`retool_reporting.gift_product_view`) on **UTC** days reproduces Looker exactly:
  1,219 orders, 1,200 GWP units, 2,335 Bonus Mini units.
- On Sydney days (this page): **1,215 gift orders, $312,861.25 gift order sales, AOV $257.50, 2,335 Bonus Mini, 1,177 GWP**
  (golden test). AOV without a gift $152.62 (+69%).
- **Looker's "Total Sales" $983.0K and AOV $806.43 are wrong**: the view repeats the order value on every gift line,
  so an order with 3 minis counts 3×. Counted once per order the same 1,219 orders are $314,135 (AOV $257.70).
- **Gift type filter** (Bonus Mini / GWP, added 8 Dec 2026): gift figures, offers and products use only the chosen
  types; "without a gift" always = orders with **no gift of any type**. Same period: Bonus Mini 799 orders, $219,043,
  AOV $274.15; GWP 682 orders, $184,073, AOV $269.90; 266 orders got both; AOV with no gift $152.62 in every view.
- Offers found match BOGOS: "GWP 43778 + 43817" (298 orders) and "GWP 43617 + 43879" (98 orders, the "spend more" tier),
  both from 23 Nov.

## Lifetime value page (`/lifetime-value`, built 9 Dec 2026)

Each customer counted once. Two views:

| Section | Who | Source | Definitions |
|---|---|---|---|
| Customers who bought in these dates | email or phone present, bought in the dates (Shopify / Shortcuts Enterprise / POS), shipping lines left out; Salon / State / Data source filters choose who | `customer_transactions` (~1.2 GB, cached) | value, orders, lifespan = their whole history **up to the period end** (all channels, shipping out); average order value = sales ÷ orders **in the dates**; bought only once = one order so far; vs the same dates last year |
| All customers | everyone with `total_orders > 0` (682,583, all have email or phone) | `sv_customer` (~55 MB) | average value = SUM(`total_order_value`) ÷ customers; median (approx.); orders = SUM(`total_orders`) ÷ customers; AOV = value ÷ orders; lifespan = first to last order per customer; spend bands; Salons only / Shopify only / both (44,333 with $0 spend in no group) |

Verified [BQ, 9 Dec 2026]: all customers 682,583, $489.85 average, median ~$130.9, 6.54 orders, AOV $74.88, 1.56
years, 42.3% once; 1.4% of customers ($5,000+) bring 28.4% of all spend, 40.9% (under $100) bring 3.7%.
Salons and Shopify customers (18,460) average $2,558 vs $477 salons only and $326 Shopify only.
Customers who bought 1-30 Nov 2026: 24,779 (Nov 2025: 27,275), value to 30 Nov $2,864.37, median $1,155,
34.6 orders, AOV $87.35, lifespan 5.0 years. Last 12 months (Dec 2025 – Nov 2026): 107,612, $1,457, 18.1 orders.
Looker's "Exclude Account" filter was not reproduced (its rule was not visible) [ASK].

### Looker check (9 Dec 2026)

How the old Looker page works (read in the report's edit mode, 9 Dec 2026; nothing changed there). All cards
follow the page dates (e.g. 1-9 Dec 2026):

| Card | Looker setup | What it really measures |
|---|---|---|
| APV | sales ÷ distinct transactions in the dates | average order value in the chosen dates |
| Purchase freq. (all time) | blend "Purchase Freq Blend": Table 1 = `customer_transactions` per `customer_identifier` in the **chosen dates** (filters: Is Transactional Data Sources, Exclude Account, Exclude WalkIn Customer, Exclude Shipping); Table 2 = the same customers' distinct transactions over **all dates** (only shipping excluded); inner join on `customer_identifier`; SUM(no_of_orders) ÷ SUM(no_of_customers) | **all-time orders of the customers who bought in the chosen dates** |
| Lifetime value | (SUM(item_amount) ÷ SUM(no_of_transactions)) × (SUM(no_of_orders) ÷ SUM(no_of_customers)) on that blend | APV of the chosen dates × all-time orders of those customers |
| Purchase freq. / customer value (12 months) | blend "Purchase Freq (12 mnth) Blend": Table 2 has a **fixed** custom range 1 Dec 2025 – 9 Dec 2026 | the "vs last year" comparison uses the same fixed window, so it is not like-for-like (+624%) |
| Avg customer lifespan | `customer_transactions`, AVG(`customer_lifespan`), filters Is Transactional Data Sources + Exclude WalkIn Customer | **average per item row**, not per customer (a bug) |

Reproduced in BigQuery for 1-9 Dec 2026 [BQ]: 7,982 customers, APV $80.23 (Looker $79.36), all-time orders per
customer 38.82 (Looker 38.80), lifetime value $3,115 (Looker $3.08K). So frequency and lifetime value are
computed correctly **for the customers active in the dates**, but that group is mostly loyal regulars, so the
numbers are far above an average customer's. They also mix two periods (APV of the dates × all-time orders).

All customers ever (with contact, `sv_customer`, each counted once) [BQ]: 682,583 buyers, 6.54 orders each, APV
$74.88, average lifetime value $489.85, median $129.08, 42.3% one order only. Average lifespan per customer 1.58
years (per item row 5.5; Looker 5.45).

Facts [BQ, 9 Dec 2026]:
- `customer_transactions.customer_lifespan` = years from the customer's first to last purchase (99% match), the
  same value on every item row (100%).
- `sv_customer.total_order_value` = all of the customer's `customer_transactions` rows added up (= Shopify +
  Enterprise + POS parts; 99.9% of customers match); `total_orders` = distinct transactions (100%).
- 605,615 `sv_customer` people have no purchases (value $0).
- Rule for our page: each customer counted once; say which customers (all buyers, or those active in the dates).


## NPS over time page (`/nps`, built 9 Dec 2026)

Source: `raw.stamped_nps_comment` (Stamped survey, one row per answer, 0-10 score; ~1,600 rows, tiny).
Not `raw.stamped_nps` (monthly summaries with duplicate / odd ranges, e.g. 1-30 and 1-31 Mar 2026, 18-22 May 2026).

| Metric | Definition |
|---|---|
| Promoters / Passives / Detractors | score 9-10 / 7-8 / 0-6 |
| NPS | (promoters − detractors) ÷ answers × 100, rounded half away from zero (as Looker; Stamped's summary truncates: Oct 2026 78 vs 79) |
| Month | answer date in Sydney time; a month only partly in the dates is compared with the same days last year |
| Changes | NPS and shares in **points** (85 → 83 = −2 pts); answers as a %; more detractors shows red |
| Comments | date, score, group, comment, our reply; **no names or emails** (Looker's table shows both) |

Verified [BQ + Looker "NPS Over Time", 9 Dec 2026]: all 36 months Jan 2024 – Dec 2026 match Looker (e.g. Oct 2026
79 from 28 answers: 23 / 4 / 1; Nov 2026 55 from 20: 14 / 3 / 3; Mar 2024 73 from 98). Last 12 months
(Dec 2025 – Nov 2026): NPS 79 from 321 answers vs 85 from 351 a year earlier.
Small samples: 3-98 answers a month (often < 20), so one answer moves a month by 5-10 points; the page says so.
Our replies can contain a customer's first name ("Good afternoon …") [ASK whether to show replies].

## Ecommerce channels page (`/ecommerce`, built 9 Dec 2026)

Four sections, one source each (one API call each, so a slow source only affects its section).
Dates: any range up to 366 days, vs the same dates last year. Opens on the last 30 days to yesterday.

| Section | Source | Definition |
|---|---|---|
| Online store | Shopify Analytics (ShopifyQL, `services/shopify_reports.py`) | Orders, Total sales, Average order value from `FROM sales`. Sessions and Conversion rate from `FROM sessions WHERE human_or_bot_session = 'human' AND session_browser_activity IN ('detected')`, Shopify admin's bot filter. Conversion = sessions that completed checkout ÷ sessions (Shopify's definition, not orders ÷ sessions). Change relative to last year like Shopify admin (10 Nov – 9 Dec 2026: 3.36% vs 3.39% = −0.9%, Shopify shows ↘ 1%; owner 10 Dec 2026). Check 9 Nov – 8 Dec 2026: 102,903 human sessions, 3.36% = Shopify admin; without the filter 150,382 / 2.45% (31% bots, fixed 10 Dec 2026). Shopify flags bots only from about Oct 2025, so earlier months are unchanged, and Jul–Sep 2026 bots were not caught (sessions 200K–355K, conversion 0.55–0.98%) |
| Where visitors come from | GA4 Data API, `sessionCustomChannelGroup:5827662466` ("Session EB Channel Grouping", Looker's list) | Sessions, GA4 purchases and revenue, and `shortcuts_booking_success` events per channel |
| Online treatment bookings | GA4 Data API, events | Booking conversion rate = `shortcuts_booking_success` ÷ `shortcuts_booknow_click` (events). Steps: Book now → salon → therapist → treatment → date/time → booked |
| Ad spend | BigQuery `raw.google_ads_campaign_all_fields` + `raw.ad_insights_custom_report` (Hevo, daily) | Google Ads: campaigns without "store location" / "college" in the name, each campaign-day rounded to cents. Meta: "Ella Baché Brand" ad account (473269746572764) only. Rules copied from Looker's `retool_reporting.channel_costs`. **Salon local ads** (Google "Store Location" campaigns, one local search ad per salon) count in **All ad spend** (the big number) but not in **Online ads** (Google + Meta), which the returns (sales per $1, spend per order) use, because they aim at salon visits, not online sales (owner, 11 Dec 2026): Nov 2026 salon local $8,921.14 (18 campaigns) vs Nov 2025 $3,310.49; online ads $51,781.36 vs $61,163.18; all ad spend $60,702.50 vs $64,473.67 (−5.8%) [API, 11 Dec 2026]. Also in the spend chart (green, on top) and the Campaigns table as their own platform "Salon local ads" (switch option "Salon local", own totals line, flag "Not for sales"): Nov 2026 18 campaigns, $8,921 spend, $6,501 Google Analytics online sales ($0.73 per $1); Google Ads totals unchanged ($22,591) |

Why these sources (owner, 9 Dec 2026):
- Store numbers from Shopify, not GA4: GA4 misses orders (Looker's own note), and the owner asked for
  "accurate data according to Shopify". The BigQuery GA4 export is not used (owner: not accurate).
- Shopify cannot split sessions into new vs returning visitors, and its own channel list puts most
  visits under "direct", so channels come from GA4's EB grouping.
- GA4 counts about twice Shopify's sessions (1–8 Dec 2026: GA4 73,814 vs Shopify 36,879); most of
  the extra is GA4 "Direct" (38,298 on 1–9 Dec vs 8,455 a year earlier), probably bots Shopify
  filters out. Do not compare sessions across the two sources.
- Booking steps exist only from 15 Jun 2026: no last-year comparison before Jun 2027 (page note).
  More people choose a salon than click "Book now" (other buttons open the widget), so a step can
  pass 100% of clicks.
- Looker's Google Ads column read `raw.campaign__custom0`, which stopped in March 2026 (Looker shows
  "–" from Apr 2026). `google_ads_campaign_all_fields` has the same numbers and continues.
- Meta's "Ella Bache College" and "Ella Baché" accounts are left out, as in Looker [ASK if wanted].
- Not built yet (Looker had them): paid search branded vs
  non-branded revenue (GA4 keyword contains "ell" or "bach"). New vs returning (with and without gift cards) is built from BigQuery, below; conversion by customer type is not (no source can split visits).

### Drop-off, channel quality and ad efficiency (10 Dec 2026)
- **Dropped out at a step** = people at the step before − people at this step (never below 0: some
  people start from other buttons). **Drop %** = dropped ÷ step before. `ecommerce_bookings.build_steps`.
- **Booking steps chart** (owner, 10 Dec 2026): grouped like Looker's "Booking events" stacked bars.
  Book now = `shortcuts_booknow_click` + website buttons (`website_booknow_PDP_treatment`,
  `website_booknow_all_treatment`, `book_now_treatment_detail`, `book_now_more_treatments`,
  `book_now_nearest_salons`, `book_now_salon_map`, `book_now_treatment_detail_sticky`,
  `book_now_treatment_listing`); Salon chosen = `shortcuts_selected_salon` +
  `website_booknow_salon_selection`; later steps are widget only. Each column is stacked widget / website.
  The booking conversion rate card stays widget clicks only (§4). Check 10 Nov – 9 Dec 2026: Book now
  16,358 + 6,556 = 22,914; Salon 17,461 + 1,123 = 18,584; Booked 2,537. Website events exist from 17 Sep 2026.
- **Which Book now button people use**: clicks per Book now event (`ecommerce_bookings.BUTTON_NAMES`),
  share = button ÷ all Book now clicks; buttons with 0 clicks stay listed. 10 Nov – 9 Dec 2026: booking
  widget 16,358 (71%), treatment listing 3,023 (13%), treatment detail 1,474, all treatments 865, product
  page 611, nearest salons 363, sticky bar 200, more treatments 14, salon map 6.
- **Brand vs non-brand search** (Ads page, owner 10 Dec 2026; replaces Looker's "Paid Search Branded / Non-Branded
  Revenue"), `paid_search.py`, `/api/ecommerce/paid-search`. One rule, `campaign_type(name)`, sorts both sales and
  spend: *excluded* = name has "store location" or "college" (same as the Ads spend); *non-brand* = name has
  "Non-Brand"; *brand* = name has the word "Brand" (e.g. "Search | Brand Core", "Brand + Product", "GSQ | Search |
  Brand"); everything else non-brand (PMAX, Demand Gen, generic search); *unknown* = GA4 "(not set)" campaign
  (google / cpc clicks that lost their campaign name), shown apart. **Sales** = GA4 Data API `purchaseRevenue`,
  EB channel "Paid Search", by `sessionGoogleAdsCampaignName` (all countries, like the rest of the Ads page).
  **Spend** = `raw.google_ads_campaign_all_fields` per campaign (`queries/ecommerce/paid_search_spend.sql`, same
  rounding as ad_spend.sql). **Return per $1** = sales ÷ spend. Checks: brand + non-brand spend = Ads page Google
  spend to the cent (Nov 2026 $22,591.49; 10 Nov – 9 Dec 2026 $23,378.31). 10 Nov – 9 Dec 2026: brand $85,525 sales
  / $12,848 spend = $6.66 per $1; non-brand $9,993 / $10,530 = $0.95; unknown $21,007 (a year before: $354).
  Looker's split matched ours for Jan–Oct 2025, then broke from Nov 2025 (brand sales shown as non-brand; brand
  near $0 in 2026), most likely when campaigns were renamed.
- **Visits per month** (Traffic sources, owner 10 Dec 2026; Looker's "Sessions"): GA4 Data API `sessions` by
  `yearMonth`, the end date's year and the 2 before (`traffic_sessions.py`, `/api/ecommerce/traffic-sessions`).
  **Country switch** on Traffic sources (`?country=australia` default, or `all`), also for the channel chart
  (`country_filter` in `ga4_reports.py`); the Ads page still uses all countries. All countries matches Looker:
  Jul 2026 746,152 (Looker 751.5K), Sep 2026 922,004 (Looker 919.9K): overseas bot traffic (mostly Singapore)
  from May 2026. Australia stays 70K–146K a month. Checks (Australia): Nov 2026 145,997; Nov 2025 111,606
  (+30.8%); Aug 2026 126,650; Jan 2024 123,466. Channels 10 Nov – 9 Dec 2026: Australia 145,648 sessions
  (Direct 27,240), all countries 274,926 (Direct 144,736). Don't add up per-country rows: a session can
  appear under more than one country, so the sum is too high.
- **Australia only** (owner, 10 Dec 2026): every GA4 booking event (Book now clicks, steps, bookings, on
  Online bookings and in the channel table's bookings) is filtered to `country = 'Australia'`
  (`ga4_reports.event_filter`). Jul–Nov 2026 this drops 1,649 of 98,274 widget clicks (1.7%) and 179 of
  12,246 bookings (1.5%); biggest: United States, Canada, New Zealand, UK, Nepal. Checks below that
  predate this (Looker's rates) can differ by about 0.1 point. Visits (sessions) are not filtered.
- **Bookings per month** (owner, 10 Dec 2026; Looker's "Online Treatment Booking CR% - GA4"),
  `ecommerce_booking_trends.py`, GA4 Data API, from Jul 2026 (clicks start 15 Jun 2026), up to 12 months.
  Chart line = **booking rate** = `shortcuts_booking_success` ÷ `shortcuts_booknow_click` (widget only, §4).
  Looker's CR% = bookings ÷ (widget clicks + website Book now events incl. `website_booknow_salon_selection`),
  shown in the tooltip; it falls after 17 Sep 2026 only because website events started then. Check, Looker's
  rate: Jul 11.9%, Aug 11.0%, Sep 9.8%, Oct 8.3%, Nov 9.0% (matches Looker).
- **Book now clicks / bookings by channel**: same events by EB channel grouping (bar lists instead of
  Looker's donuts). About 38.6% of bookings have no channel ("Untracked (not set)"; Looker 38.7%),
  from the cross-domain tracking gap (CLAUDE §5.3).
- **Channel conversion rate** = GA4 orders ÷ sessions; **value per visit** = GA4 revenue ÷ sessions;
  **share of sales** = channel GA4 revenue ÷ all GA4 revenue. `ecommerce_channels.build_rows`.
  The chart leaves out channels under 200 visits for these rates (too few to judge).
- **Sales per $1 of ads** = Shopify total sales ÷ (Google + Meta spend): all online sales, so a trend
  measure, not a return on ads. **Ad spend per order** = (Google + Meta spend) ÷ Shopify orders (lower is better).
- **Google / Meta Ads return** = GA4 Paid Search / Paid Social revenue ÷ that platform's spend; GA4
  misses some sales, so a floor. `ecommerce_efficiency.build_efficiency` (`/api/ecommerce/ad-efficiency`).
- The "What stands out" insight cards were tried and removed on 10 Dec 2026 (owner).
- Check, 10 Nov – 9 Dec 2026 vs same days 2025: sales per $1 of ads $12.93 (last year $12.22); ad spend
  per order $14.33 ($14.99); Google $5.23 per $1 ($4.17); Meta $0.61 ($0.63); booking drop biggest at
  "Date and time chosen" (5,615 people, 45%).

### Checks (9 Dec 2026)
| Check | Ours | Looker |
|---|---|---|
| Google Ads Feb 2026 / Nov 2025 | $11,154.71 / $29,734.35 | same |
| Meta Ads Feb 2026 / Sep 2025 / Nov 2025 | $13,933.65 / $14,348.52 / $31,428.83 | same |
| GA4 bookings by channel 1–9 Dec 2026 | Untracked 302, Organic Search 256, Direct 105, Email 47, Paid Search 37, Paid Social 33 | same (Organic 252 at Looker's earlier load) |
| GA4 booking steps 1–9 Dec 2026 | Book now 4,642, Booked 797 → 17.2% | Booked 793 |
| Shopify 1–30 Nov 2026 | 150,732 sessions, 3,741 orders, $704,854.85, conversion 2.44% (Nov 2025: 2.91%) | (Shopify admin) |

Golden test: `test_ad_spend_matches_looker_channel_costs`; end-to-end: `frontend/e2e/ecommerce.spec.js`.

## Online store: new vs returning customers (BigQuery, `/api/ecommerce/customer-types`, 10 Dec 2026)

Replaces Looker's GA4 "Customer Conversion Gift Cards". GA4 decides "new" from cookies (a new phone = new), and bot visits inflated it Jun–Oct 2026. The owner chose BigQuery on 10 Dec 2026.

- **Source:** `customer_transactions`, `data_source = 'Shopify'`, Total sales scope (`is_revenue = 1`, no account or shipping lines). SQL is in `queries/ecommerce/customer_types.sql`; the service is `services/ecommerce_customer_types.py`.
- **New / returning:** `customer_type`, the same rule as the Products page. New = first-ever Ella Baché purchase that day (any channel). Returning = bought before, so a salon customer's first online order counts as returning.
- **New customers** = customers − returning customers (Looker's rule).
- **Orders** = distinct `transaction_id`. **Sales** = `SUM(item_amount)`.
- **Order value** = sales ÷ orders, per type. **Returning share** = returning sales ÷ all sales; its change is in points.
- **Without gift cards:** leave out lines where `is_gift_card = 'Is Gift Card'`. A customer who bought only a gift card is not counted.
- **Months shown:** 13, oldest first. Each is compared with the same month last year; the month in progress with the same days last year.
- **Score cards:** the latest full month.
- **Not shown:** conversion rate per customer type. No source knows which visits come from existing customers.
- **Check (Nov 2026, all orders):**

| Measure | New | Returning |
|---|---|---|
| Customers | 754 (LY 831) | 2,718 (LY 3,069) |
| Sales | $118,854.51 = $91,504.51 products + $27,350 gift cards | $523,274.72 = $501,874.72 + $21,400 |
| Orders | 791 | 2,957 |
| Order value | $150.26 | $176.96 |

  Returning share: 81.5% (LY 82.4%).

## Ads – Campaigns table (`/api/ecommerce/ad-campaigns`, 10 Dec 2026)

One row per Google Ads / Meta Ads campaign that spent or sold in the dates (same campaigns as Ad spend:
no store-location / EB College Google campaigns, Meta account 473269746572764).
- **Spend**, **Platform says**: BigQuery (`raw.google_ads_campaign_all_fields` cost_micros / conversions_value;
  `raw.ad_insights_custom_report` spend / action_values_onsite_web_purchase = Meta's 7-day click + 1-day view).
- **Sales (GA4)**: GA4 Data API purchaseRevenue, last click. Google: EB channel "Paid Search" by
  `sessionGoogleAdsCampaignName`, matched to any name the campaign had. Meta: "Paid Social" by `sessionCampaignName`,
  grouped by campaign type (DPA / ASC / Consideration / Traffic / Awareness …, `ad_campaign_types.meta_type`) and
  shared between that type's campaigns by spend ("≈" when shared). Sales with no matching campaign are shown as
  "not matched" under the table.
- **Return per $1** = Sales ÷ Spend (vs same dates last year). **Check**: Under $1 (return < 1), No sales,
  Not for sales (traffic / awareness / leads); only campaigns with ≥ $100 spend.
- Checked 10 Nov – 9 Dec 2026: Google spend $23,378.31 and Meta $30,553.69 = Ad spend section; Google sales
  $95,517.70 = brand + non-brand section, not matched $21,006.80 = its "no campaign name" line. 12 campaigns.
  Platform claims: Google $210,391 (2.2× GA4), Meta $127,253 (7.0× GA4).

## Online store – Visit to purchase (`/api/ecommerce/funnel`, 10 Dec 2026)

Shopify ShopifyQL `FROM sessions` (human sessions, same bot filter as the score cards and Shopify admin):
visits (`sessions`) → added to cart (`sessions_with_cart_additions`) → started checkout
(`sessions_that_reached_checkout`) → bought (`sessions_that_completed_checkout`). Each step's share of visits and
share of the step before; changes vs the same dates last year in points; "left" = previous step − this step;
"Biggest drop" = the step with the largest share leaving. Bought ÷ visits = Shopify's conversion rate.
Checked 9 Nov – 8 Dec 2026: 102,903 → 8,102 (7.87%) → 5,517 (5.36%) → 3,458 (3.36%), same as Shopify admin's funnel.

### Visit to purchase: chart and details (10 Dec 2026)

- **The funnel (column chart)** (`funnel/FunnelBarChart.jsx`): one column per step, to scale (visits → added to cart →
  started checkout → bought; Bought in green). The faded red cap on each column = visits that reached the step before
  but left at this one, so each column stands as tall as the step before. Above: count and "▼ 92% left" (lost ÷ step
  before). Below: step name, share of all visits, change vs same dates last year (points).
- **Details** (`/api/ecommerce/funnel-details`, `services/ecommerce_funnel_details.py`, `funnel_groups.py`,
  `funnel_rates.py`; ShopifyQL sessions, people only; 7 queries cached together):
  - *Each step, month by month* (13 months): Added to cart = carts ÷ visits; Went to checkout = checkouts ÷ carts;
    Purchase = bought ÷ checkouts. Jul–Sep 2026 shaded "Bot visits": ~250K/month bot visits from Singapore
    (Sep 2026: 252,558 of 354,807 visits) pull Added to cart per visit down; later steps are not affected.
  - *By device* (`session_device_type`): added to cart and bought, % of visits.
  - *Conversion by segment* table (renamed 11 Dec 2026, was "Who buys, and who only looks"): by traffic source
    (`referrer_source`), landing page or device; visits, share, added to cart / started checkout / bought as % of that
    segment's visits, bought vs last year in points. Unknown / tiny values merged into "Other / not recorded".
  - Landing page groups (11 Dec 2026, `services/landing_pages.py`): from the page address (`landing_page_path`,
    `LIMIT 10000` because Shopify stops at 1,000 rows; ~1,050 addresses a month), not Shopify's page type. Home page;
    Sales & offers (collections with "sale", black-friday, special-offers pages); Treatments (/collections/treatments,
    treatment-packages, beauty-treatments, *-treatments, waxing*); Gifts & gift cards (gift collections, gift card
    product); Product categories (other collections); Product pages; Salon pages & salon finder (every other /pages/);
    Brand & info pages (about, franchise, careers, policies, campaign and skin-advice pages: list in the file);
    Site search; Blog; Cart, checkout & account (people coming back to finish a purchase).
    Checked 10 Nov – 9 Dec 2026, Australia, people only (total 97,741 visits = Shopify's total): salon pages 31,372
    (32.1%, 0.60% bought); product pages 17,786 (3.64%); home 15,350 (6.57%); sales & offers 11,487 (7.36%);
    product categories 10,722 (3.86%); treatments 5,851 (6.0%, 1.03% added to cart, 0.38% bought: people browsing
    salon treatments, not shopping); gifts 2,210 (3.67%); other 17 visits.
- Checked 10 Nov – 9 Dec 2026 (Shopify): mobile 83,779 visits, 6.94% added to cart, 2.68% bought; computer 17,756,
  12.17% / 6.52%; social media 13,142 visits, 0.74% bought; email 1,433, 5.44%; salon & info pages 33,343 visits (32%),
  0.61% bought. Monthly cart → checkout 65–75%, checkout → bought 57–67% (Dec 2025 – Dec 2026).
- No "key findings" text on the page (owner, 10 Dec 2026): charts and tables only.

### Visit to purchase: Looked around step and device switch (10 Dec 2026)

- New step **Looked around** = Shopify `sessions − bounces` (visits that went past the first page). Shopify has no
  "viewed a product" count in its sessions data, so this is the closest real step. Checked 9 Nov – 8 Dec 2026:
  102,903 visits, 56,755 bounces → 46,148 looked around (44.8%) → 8,102 added to cart (17.6% of those).
- Funnel **device switch** (All devices / Mobile / Desktop / Tablet): `/api/ecommerce/funnel?device=…` adds
  `session_device_type = '…'` to the same query. Mobile 9 Nov – 8 Dec 2026: 83,674 → 36,667 → 5,815 → 3,768 → 2,235.
- The "From visits / From cart" switch was removed (owner). Device label "Computer" renamed **Desktop**.

## Dashboard audit changes (10 Dec 2026)

### Sales pages (Product sales, Treatment sales)
- **Category names:** one name per category. Merged: Serum → Serums, Mask → Masks, Refund → Product Refund, WaxingFor Her / Waxingfor Her → Waxing For Her, WaxingFor Him → Waxing For Him, Piercingss → Piercings (`services/sales_category_names.py`; filter, options and charts all use the merged names).
- **Product lists:** the By category / state / salon bars and the product table leave out gift cards (`is_gift_card = 'Not Gift Card'`); they have their own "Gift cards sold" panel. Score cards and the Salons vs Shopify donut still include gift cards (as Looker). Oct 2026: $1,092,732 incl. gift cards; $939,132 excl.; gift cards $153,600 [BQ].
- **Breakdown order:** top N named groups (category top 8, state and salon top 10), then "Others", then unknown groups in brackets, last and grey. "(No category)" is still 77% of product sales (Oct 2026, excl. gift cards) and 49% of treatment sales: a source-data gap.
- **Salon names:** Shopify rows with no salon = "Shopify (no salon linked)" (88% of no-salon product sales, Oct 2026); salon rows with no salon = "(Salon not recorded)".
- **Month by month:** section sales (same rows as the score card) for the last 13 months up to the end date, against the same month last year; a part month is compared with the same days last year. Oct 2026 products $1,092,731 = BigQuery.

### Customer trends and Salon performance
- Score cards cover the chosen dates vs the same dates last year. The month-by-month chart (and the Trends monthly table) always shows the last 13 months up to the page's end date, whatever the start date; the month in progress is compared with the same days last year. Checks: Salons Dec 2025 = 31,170; Nov 2026 = 22,726; Trends all channels 10 Nov – 9 Dec 2026 = 27,845 vs 30,559 [BQ].

### Customer lifetime value – "Where they buy"
- Donut of everyone who has ever bought: Salons only / Shopify only / Salons and Shopify, plus "$0 spend (free items)" in grey (44,330 customers, ~6%, 10 Dec 2026: orders but $0 total spend), so slices add to 100%. Average value per group = all-time spend ÷ customers.

### NPS
- Month charts always show the last 13 months up to the end date (that month "to date"); score cards follow the dates. Chart: share of promoters / passives / detractors per month (100% columns) with NPS as a line; months with fewer than 20 answers are faded ("small sample": one answer moves the score 5+ points). Check: Oct 2026 = 28 answers, NPS 79; Nov 2026 = 20, NPS 55 [BQ].
- Comments table: date, score and group, comment; sortable by date or score (backend whitelist), searchable, filter by group. Our reply text is not shown (it greets customers by first name); only "We replied".

### Online store, Online bookings, Traffic
- **"Visitors from" switch** (Australia default / All countries): limits Shopify visits to `session_country_code = 'AU'` for Sessions, Conversion rate, Visit to purchase (funnel, device, month by month, groups) and the monthly Conversion rate. Orders, sales and AOV always count every order. Nov 2026: Australia 98,552 visits, 3,427 bought = 3.48%; all countries 106,338 visits = 3.27%; orders 3,741 [Shopify].
- Month by month no longer has Total sales (it repeated "Sales per month (new vs returning)").
- Bookings: "Booking widget clicks" (score card, rate denominator) vs "All Book now clicks" (drop-out chart; adds website buttons from 17 Sep 2026).
- Traffic channels: Untracked / Unassigned always last and grey. Shopify visits and GA4 sessions differ by design (different tools and rules; Shopify removes more bots): hover note on both pages.

### Ad performance
- Spend per month: always the last 13 months ending with the end-date month (or from the start month if the dates go back further); score cards follow the chosen dates. Older months are whole months; the month in progress is "to date" and compared with the same days last year. Brand vs non-brand monthly charts: also 13 months. Check: Nov 2026 $51,781 vs $61,163 last year.
- Spend vs return, per campaign: one dot per campaign from the Campaigns table (same rows and platform switch, up to 100 by spend): spend (log scale) against return per $1 (GA4 sales ÷ spend); dashed line at $1 = break-even. Campaigns with no spend are not drawn.

## Gift products – BOGOS offers table (10 Dec 2026)
- Source: BOGOS API, read-only (`GET https://api.bogos.io/app/offers/gifts`): every gift offer with id, name and on/off only (35 offers, 3 on, 10 Dec 2026). No bundles, discounts or boosters on this account; no dates, gift lists or usage numbers. All figures still come from Shopify orders in BigQuery.
- Product codes = the 5-digit numbers in the BOGOS offer name (the year, 4 digits, is never taken). Dates typed in the names are not used. Gift names / photos for offers not given in the dates come from `raw.gift_products` (`queries/gifts/gift_catalog.sql`).
- Check 9 Dec 2026 vs BOGOS's own report (Analytics, Top offers): GWP 43778 + 43817 = 26 orders, $6,360.50 (BOGOS 26, A$6,361); GWP 43617 + 43879 = 13, $3,736.50 (13, A$3,737); Bonus Mini Nov 30- Dec 6 (id 243684) = 13, $3,736.50 (13, A$3,737), its gifts are now 43776 + 51706 + 52836 although the name still says 43210 + 43277. 1 gift order had no tag. Tag coverage: 93-100% of gift orders per month, Sep 2025 - Dec 2026. Product names are not shown under the offer name (photos, names on hover; owner 10 Dec 2026).
- Paging: `/api/gifts/offers` returns 10 offers at a time (`offset`, `limit` ≤ 50, `next_offset`, counts per view); the page shows 1–10 and "Load more" asks for 11–20 and so on. BOGOS itself has no paging (docs checked 10 Dec 2026), so the backend reads all offers once (cached) and slices.
- Table "Gift offers": iOS switch = on/off in BOGOS (read-only); views In these dates (given or on now, default) / On now / All offers; on first, then by orders; "Not matched" last in grey. Gift type column + its own type filter (All types / Bonus Mini / GWP); view counts as badges; "Active" wording (owner, 10 Dec 2026). The Gift products table has no Active column.
- Check 10 Nov – 9 Dec 2026 (BOGOS tag): GWP 43778 + 43817 = 322 orders, $88,809; GWP 43617 + 43879 = 110; Bonus Mini Nov 23 - Nov 26 (236071) = 311; Bonus Mini Nov 30- Dec 6: id 241413 (now off) = 46 orders 1-6 Dec, id 243684 (on) = 24 orders 7-9 Dec with new gifts; 91 gift orders without a tag. The old name-code matching had given 243684 all 276 orders.
- If BOGOS cannot be reached the page still works, without the offers table, with a note.
