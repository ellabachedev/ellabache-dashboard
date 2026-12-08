// Plain-language explanations for the Gift products page ("Name = a + b" style).
// Wording only: the real rules live in the backend. Keep in sync with docs/metrics.md.
export const GIFTS_HELP = {
  gift_orders: {
    term: 'Orders with a gift',
    text: 'Orders with a gift = Shopify orders that got at least one free gift (Bonus Mini or GWP).',
    note: 'A gift is a $0 line added by BOGOS. Each order counts once, however many gifts it got.',
  },
  gift_share: {
    term: 'Share of Shopify orders',
    text: 'Share of Shopify orders = orders with a gift ÷ all Shopify orders.',
  },
  gift_sales: {
    term: 'Gift order sales',
    text: 'Gift order sales = what customers paid for the orders that got a gift (incl. shipping and GST).',
    note: 'Each order counts once. The old Looker page added an order again for every gift in it, so it showed about 3× more.',
  },
  gift_aov: {
    term: 'AOV with a gift',
    text: 'AOV with a gift = gift order sales ÷ orders with a gift.',
    note: 'Compare with "AOV without a gift". Gifts need a minimum spend, so a higher AOV is expected; it shows a link, not proof that the gift caused it.',
  },
  other_aov: {
    term: 'AOV without a gift',
    text: 'AOV without a gift = sales of Shopify orders with no gift ÷ those orders.',
    note: 'Always orders with no gift of any type, also when the Gift type filter is on.',
  },
  units_bonus_mini: {
    term: 'Bonus Minis given',
    text: 'Bonus Minis given = units of free samples / minis added to orders.',
  },
  units_gwp: {
    term: 'GWPs given',
    text: 'GWPs given = units of gift-with-purchase products added to orders.',
  },
  offers: {
    term: 'Offers',
    text: 'Offers = gifts given together on the same days, worked out from the orders (not from BOGOS).',
    note: 'Dates are the first and last day the gift was actually given. A "spend more" tier shows as its own offer.',
  },
}
