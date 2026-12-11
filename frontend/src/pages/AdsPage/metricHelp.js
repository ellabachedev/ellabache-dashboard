// Plain-language explanations for the Ads page (simple words + a small example).
// Wording only; keep in sync with docs/metrics.md.

export const AD_HELP = {
  all_ads: {
    term: 'All ad spend',
    text: 'All ad spend = Google Ads + Meta Ads + salon local ads, everything we paid for ads in the dates.',
    example: '$22.6K Google + $29.2K Meta + $8.9K salon local = $60.7K.',
  },
  total: {
    term: 'Online ads',
    text: 'Online ads = Google Ads + Meta Ads: the ads that aim at sales on the online store.',
    example: '$22.6K Google + $29.2K Meta = $51.8K.',
    note: 'The returns below use this, not all ad spend: salon local ads bring salon visits, not online sales.',
  },
  google: {
    term: 'Google Ads',
    text: 'Google Ads = spend on Google Ads campaigns, without store-location and college campaigns (as Looker).',
  },
  meta: {
    term: 'Meta Ads',
    text: 'Meta Ads = Facebook and Instagram ad spend of the “Ella Baché Brand” ad account (as Looker).',
    note: 'The college ad account is not included.',
  },
  salon_local: {
    term: 'Salon local ads',
    text: 'Salon local ads = Google search ads for one salon each (named “Store Location” in Google Ads), shown to people searching near that salon.',
    example: 'Someone in Carindale searches “facial near me” and sees an ad for the Carindale salon, with its address and a call or directions button.',
    note: 'They aim at salon visits and bookings, which Google can’t see, so they show few online sales. That’s why they count in all ad spend but not in the returns below.',
  },
}

export const EFFICIENCY_HELP = {
  sales_per_ad_dollar: {
    term: 'Sales per $1 of ads',
    text: 'Sales per $1 of ads = Shopify total sales ÷ Google + Meta ad spend.',
    example: '$700K sales and $54K ad spend → $12.93 of sales per $1.',
    note: 'Counts all online sales, also those not from ads: use it to follow the trend.',
  },
  ad_cost_per_order: {
    term: 'Ad spend per order',
    text: 'Ad spend per order = Google + Meta ad spend ÷ Shopify orders.',
    example: '$54K ad spend and 3,764 orders → $14.33 per order. Lower is better.',
  },
  google_return: {
    term: 'Google Ads return',
    text: 'Google Ads return = sales Google Analytics links to Paid Search ÷ Google Ads spend.',
    example: '$122K tracked sales and $23K spend → $5.23 per $1.',
    note: 'Google Analytics misses some sales, so the real return is a bit higher.',
  },
  meta_return: {
    term: 'Meta Ads return',
    text: 'Meta Ads return = sales Google Analytics links to Paid Social ÷ Meta Ads spend.',
    example: '$19K tracked sales and $31K spend → $0.61 per $1.',
    note: 'Social ads often lead to a purchase later through another channel, so this is a floor.',
  },
}

// Brand vs non-brand search. Keys: `${campaign type}_${card}` (e.g. brand_sales).
const BRAND = 'Brand = Google Ads campaigns named “Brand” (e.g. “Search | Brand Core”).'
const NON_BRAND = 'Non-brand = all other Google Ads campaigns (search, shopping, video), without salon and college ads.'
export const PAID_SEARCH_HELP = {
  brand_sales: {
    term: 'Brand search sales',
    text: 'Sales = online sales Google Analytics links to a brand-search ad click.',
    example: BRAND,
  },
  brand_spend: {
    term: 'Brand search spend',
    text: 'Ad spend = Google Ads cost of the brand campaigns.',
    example: BRAND,
  },
  brand_return_per_dollar: {
    term: 'Brand search return',
    text: 'Return per $1 = brand sales ÷ brand ad spend.',
    example: '$85.5K sales and $12.8K spend → $6.66 per $1.',
    note: 'Many of these people were already looking for Ella Baché, so some would have bought anyway.',
  },
  non_brand_sales: {
    term: 'Non-brand sales',
    text: 'Sales = online sales Google Analytics links to a non-brand ad click.',
    example: NON_BRAND,
  },
  non_brand_spend: {
    term: 'Non-brand spend',
    text: 'Ad spend = Google Ads cost of the non-brand campaigns.',
    example: NON_BRAND,
  },
  non_brand_return_per_dollar: {
    term: 'Non-brand return',
    text: 'Return per $1 = non-brand sales ÷ non-brand ad spend.',
    example: '$10.0K sales and $10.5K spend → $0.95 per $1.',
    note: 'These ads find new people, who often buy later through another channel, so this is a floor.',
  },
}
