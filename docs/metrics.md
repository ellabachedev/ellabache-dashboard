# Metric definitions

Each metric is defined once (SQL view in `sql/views/` or one backend service function).
Keep this file in sync with section 4 of CLAUDE.md.

## Products page â€” "National > Total" KPIs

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
| Average order value (AOV) | Total sales Ã· Orders |
| Total customers (Customer Count) | `COUNT(DISTINCT customer_identifier)` |
| New customer sales (New Customer Revenue) | `SUM(item_amount)` where `customer_type = 'New Customer'` |
| Returning customer sales (Returning Customer Revenue) | `SUM(item_amount)` where `customer_type = 'Returning Customer'` |
| Returning customers (Returning Customers) | `COUNT(DISTINCT customer_identifier)` where `customer_type = 'Returning Customer'` |
| New customers (New Customers) | **Total customers âˆ’ Returning customers** (a customer with both New and Returning rows in the period counts as Returning). Counting distinct `'New Customer'` rows directly over-counts |
| vs last year | Same calendar dates one year earlier, same filters; both periods stop at the last day every source has complete data (`services/periods.py`) |

## Products page â€” "National > Products" KPIs

Base filter (reverse-engineered from Looker, verified 24 Nov 2026): `item_type = 'Product'` only.
**No `is_revenue` filter and no gift-card filter**, so salon gift-card sales (stored by Shortcuts as
`item_type = 'Product'`, `is_revenue = 0`) are included. Same formulas as the Total section.

| On the page (Looker name) | Definition |
|---|---|
| Product sales (Product Revenue) | `SUM(item_amount)` where `item_type = 'Product'` = salon products + Shopify products + gift cards sold (Shopify + salon) |
| Orders with products (Product Transactions) | `COUNT(DISTINCT transaction_id)` where `item_type = 'Product'` |
| Average product order value (AOV - Products) | Product sales Ã· Orders with products |
| Total / New / Returning customers, New / Returning customer sales | As in the Total section, restricted to `item_type = 'Product'` |
| Product sales: Salons vs Shopify (panel under the cards, since 4 Dec 2026) | Same rows, split by channel: `data_source = 'Shopify'` â†’ Shopify (online), Shortcuts Enterprise / POS â†’ Salons; sales + orders, vs last year (`queries/sales/channel_split.sql`, scope `products`). Verified in BigQuery 4 Dec 2026: Oct 2026 Salons $779,211.67 / 6,578 orders, Shopify $313,519.82 / 1,823 (orders add up to Orders with products, 8,401); Oct 2025 Salons $894,166.03 / 7,609, Shopify $340,868.66 / 2,076 |

Verified (Data Source = Shortcuts Enterprise + Shortcuts POS, 1â€“24 Nov 2026): Product Revenue
$596,216.13 (Looker $596.22K) Â· Transactions 4,946 (5K) Â· AOV $120.55 ($120.55) Â· Customers 4,172 (4K)
Â· New 981 (981) Â· Returning 3,191 (3K) Â· New Cust Rev $128,974.08 ($128.97K) Â· Returning Cust Rev
$467,242.05 ($467.24K). Of the $596.2K, $98.3K is gift cards (`is_gift_card` <> 'Not Gift Card').

## Treatments â€” Total treatment revenue

Looker filter: `item_type = 'Service'` (its "exclude Shipping" is redundant: Shipping rows are never Service).
Definition: `SUM(item_amount)` where `item_type = 'Service'`. Sources: Shortcuts Enterprise + Shortcuts POS;
Typeform rows are also `Service` but always $0 and `is_revenue = 0` (booking-form entries) â€” they add
nothing to revenue but would inflate transaction counts, so exclude them (`is_revenue = 1`) when counting.

Verified 24 Nov 2026: 1â€“23 Nov 2026 = $1,369,272.36 (Looker $1.37M); Enterprise $1,127,800.47 + POS
$241,471.89. Same dates 2025: $1,486,106.86 (âˆ’7.9%). No salon rows for 24 Nov 2026 yet (salon data lags ~1 day).

## Treatments page (built 27 Nov 2026)

| Metric | Definition | Implemented in |
|---|---|---|
| Treatments section | `item_type = 'Service' AND is_revenue = 1`; same formulas as Products (revenue, distinct transactions = "Treatment visits", customers, new = customers âˆ’ returning) | `backend/app/services/sales_sections.py` + `queries/sales/kpis.sql` |
| Total section | **Same rule as the Products page** (`is_revenue = 1`, no Account/Shipping). Looker's page 2 Total showed different numbers ($2.30M / 27K vs page 1's $2.27M / 22.2K) with an unknown rule; the dashboard uses one Total everywhere [ASK owner if page 2's own Total is needed] | same |
| Treatment table / breakdowns | One row per `item_name` / top 10 by category, state, salon, same scope | `queries/sales/items_table.sql`, `breakdown.sql` |

Verified 1â€“23 Nov 2026 (check: `sql/checks/treatments_kpis.sql`): revenue $1,368,621.46 Â· visits 16,937 (Looker 16,941)
Â· customers 14,984 Â· new 1,007 Â· new customer revenue $95,472.54. Including the 52 Typeform rows would give 16,989 visits,
so Looker leaves them out too.

## Trends page (built 27 Nov 2026)

Source: `retool_reporting.customer_counts_monthly` (built upstream; the old report's Trends page reads it too), one row per
month and `source`: 'Online' â†’ Online, 'Shortcuts ERP' â†’ Salons, 'Online and Shortcuts ERP' â†’ All channels. `ly_*` columns =
same month last year. Implemented in `backend/app/services/trends.py`.

| Metric | Definition | Status |
|---|---|---|
| Customers (Online) | Distinct Shopify customers in the month | Verified Oct 2026: 1,764 |
| New customers (Online) | **First purchase in that channel** (first online order, even if they visited a salon before) | Verified Oct 2026: 528 |
| Customers / New (Salons, All) | Not reproduced. Salon customers â‰ˆ customers with a treatment (Oct 2026: 19,862 vs 19,880) but other months differ; new â‰  first treatment or first salon visit | **[ASK]** who builds the table and the rule |
| Month in progress | Shown as "to date", **no year-on-year change** (last year's value is a full month) | â€” |
| `cost` column | Same value for every source each month (Oct 2026 $18,942.98): probably total marketing spend. Looker's "CCA" chart likely = cost Ã· new customers | **[ASK]** source and meaning; not shown on the page |

"New" on Trends â‰  "new" on Products/Treatments (new to Ella BachÃ© anywhere). The page says so in a tag and the hover help.

## How "new customer" is decided (checked in BigQuery 26 Nov 2026)

`customer_type` is computed upstream (not by this app or Looker; both just read it):
- A row is `New Customer` exactly when `DATE(purchase_date) = DATE(first_transaction_date)`, otherwise
  `Returning Customer` (Oct 2026: 7,916 / 7,916 New rows on the first date; 84,766 / 84,766 Returning rows after it).
- The first date is across all channels: no customer tagged New in Oct 2026 had bought earlier in any source.
- Same first day online and in a salon: tagged New in both (8 customers, Jan 2025 â€“ Nov 2026; all New in both).
- Customer key = `customer_email_phone` (email/phone match), **except** salon customers with no email or
  phone (Oct 2026: 1,471 of 7,916 New rows): they get another key, so they cannot be matched to online
  purchases and may be counted as new more than once.
- Dashboard card "New customers" = customers âˆ’ returning customers in the period, so someone whose first
  visit and a later visit both fall in the period counts as returning (same as Looker).

## Salons Data Year on Year (`retool_reporting.salons_data_yoy`), checked 26 Nov 2026

Reproduced exactly from `customer_transactions` for Oct 2026 (All Salons: customers 22,919, returning
20,314, new 2,605) with: `data_source` IN ('Shortcuts Enterprise', 'Shortcuts POS'), **no other filter**
(gift cards, prepayments and other non-revenue rows included), customers = distinct `customer_identifier`,
returning = distinct customers with a 'Returning Customer' row in the month, new = customers âˆ’ returning.
"Sum of individual salons" (2,608 new) is slightly above "All Salons" (2,605): a few people visit 2+ salons.

Two valid "new customers in a month" counts (Oct 2026):
| Count | Salons | Online |
|---|---|---|
| Dashboard rule: customers âˆ’ returning (used by Looker and `salons_data_yoy`) | 2,605 | 403 |
| People whose first-ever purchase was in the month | 3,116 | 412 |
The 511-person gap = new in October who came back again in October (counted as returning by the dashboard rule).
New salon customers without email/phone: 974 of 2,605 (dashboard rule), 981 of 3,116 (first-purchase rule).

## New salon customers are inflated by customers without email/phone (checked 26 Nov 2026)

Rebuilt Jan 2019 â€“ Oct 2026 from `customer_transactions` (salon sources, new = customers âˆ’ returning):
all 94 months and all 5,522 salon-months match `salons_data_yoy` exactly (total 532,816). Nobody is tagged
new in two months, and no "new" customer had an earlier purchase in any source. **But:**
- Customers with no email/phone get a fresh key almost every visit (Oct 2026: 1,091 keys, 1,202 transactions,
  981 tagged new = 90%; with contact: 9.8% tagged new). Only 1.5% of no-contact "new" customers ever come back,
  vs 46.1% of those with contact (Jan 2025 â€“ Oct 2026).
- No-contact share: 18.0% of all salon customers, 35.8% of new ones, 1.1% of returning-only ones.
- New salon customers **with email/phone only** (reliable, a minimum): Nov 2025 â€“ Oct 2026 = 20,810
  (1,734/month) vs 25,000 the year before (âˆ’16.8%). The all-customer figure for the same months is 36,632 (3,053/month).
- December's spike is mostly no-contact customers (Dec 2025: 5,638 all vs 2,242 with contact). Salon shares differ a
  lot (Pacific Fair last 12 months: 2,628 all vs 920 with contact; Carindale 1,039 vs 998).

## Verified numbers (regression checks)

Period 1â€“24 Nov 2026 (month to date) vs 1â€“24 Nov 2025. Query: `sql/checks/products_total_kpis.sql`.
Small gaps vs Looker are from data refreshing between the screenshot and the query.

| Metric | Looker | BigQuery | YoY (BQ) | Verified on |
|---|---|---|---|---|
| Total Revenue | $2.27M | $2,273,039.61 | â€” | 24 Nov 2026 |
| Total Transactions | 22.2K (âˆ’13.8%) | 22,226 | âˆ’13.8% | 24 Nov 2026 |
| AOV | $102.25 (âˆ’0.0%) | $102.27 | âˆ’0.0% | 24 Nov 2026 |
| Customer Count | 18,703 (âˆ’13.8%) | 18,698 | âˆ’13.8% | 24 Nov 2026 |
| New Customer Revenue | $242.25K (âˆ’29.5%) | $242,253.98 | âˆ’29.5% | 24 Nov 2026 |
| Returning Customer Revenue | $2.03M (âˆ’11.5%) | $2,030,785.63 | âˆ’11.5% | 24 Nov 2026 |
| New Customers | 2,029 (âˆ’28.8%) | 2,027 | âˆ’28.8% | 24 Nov 2026 |
| Returning Customers | 16,674 (âˆ’11.6%) | 16,671 | âˆ’11.6% | 24 Nov 2026 |

Note (25 Nov 2026): these 1â€“24 Nov values were captured before 24 Nov salon sales arrived, so they
have since grown (e.g. Total Revenue for 1â€“24 Nov is now ~$2.40M). That is expected, not a bug.
Regression checks now use a closed month (below).

## Products page â€” table, gift cards

| Metric | Definition | Implemented in |
|---|---|---|
| Product table | One row per `item_name`, `item_type = 'Product'`; revenue = `SUM(item_amount)`, orders = distinct transactions, quantity = `SUM(item_qty)`. Sortable (revenue, orders, quantity, name); optional name search | `backend/app/queries/products/items_table.sql` |
| Gift cards sold (salons vs online), on the page since 4 Dec 2026 | `item_type = 'Product'`, `is_gift_card = 'Is Gift Card'`, all sources, `is_revenue` not checked; channel = Shopify â†’ online, Shortcuts Enterprise / POS â†’ salons; sales = `SUM(item_amount)`, orders = distinct transactions; vs same dates last year. Cards **used** to pay (`GiftCertificate`) not included. Verified in BigQuery 4 Dec 2026: Oct 2026 online $50,900 / 350 orders, salons $102,699 / 761; Oct 2025 online $54,250 / 387, salons $122,113 / 907 | `backend/app/queries/sales/channel_split.sql (scope gift_cards)` |
| Gift cards by value (not on the page since 4 Dec 2026; kept for page 9) | Shopify only, `item_type = 'Product'`, `is_gift_card = 'Is Gift Card'` (e.g. "Beauty Gift Cards - $150"), grouped by item name. **Aggregates only**, no customer details (Looker's version lists names, emails, phones) | `backend/app/queries/products/gift_cards.sql` |
| All-time Customer Count (Looker 1.9M) | **Not built.** No tested rule reproduces it: distinct `customer_identifier` ever = 1.01M, distinct `customer_email_phone` = 0.68M, distinct `customer_id` = 0.86M, identifier per source = 1.10M (checked 25 Nov 2026). [ASK] owner | â€” |

## Golden numbers: October 2026 (closed month) â€” used by `RUN_INTEGRATION=1 uv run pytest -m integration`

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
