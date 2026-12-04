import { TOTAL_HELP, aovHelp, customerHelp } from '../../utils/salesMetricHelp.js'

// Plain-language explanations for every number on the Products page.
// One group per KPI section (key = section id in pageConfig.js, then API field).
export const METRIC_HELP = {
  total: TOTAL_HELP,
  products: {
    revenue: {
      term: 'Product sales',
      text: 'Product sales = salon products + Shopify products + gift cards sold (Shopify + salon).',
      note: 'No treatments. Gift cards count when sold, not when used.',
    },
    aov: aovHelp('Average product order value', 'order with products'),
    transactions: {
      term: 'Orders with products',
      text: 'Orders with products = orders with at least 1 product.',
      example: '2 creams + a facial on one receipt = 1 order.',
    },
    ...customerHelp({ bought: 'a product', onlyNote: ' (products only)' }),
  },
}

// "Product sales: Salons vs Shopify" panel.
export const CHANNEL_HELP = {
  total: METRIC_HELP.products.revenue,
  salons: {
    term: 'Salons',
    text: 'Salons = products and gift cards sold at the salon counter.',
  },
  online: {
    term: 'Shopify (online)',
    text: 'Shopify (online) = products and gift cards bought on the Ella Baché website.',
  },
}

// "Gift cards sold" panel (salons vs online).
export const GIFT_CARD_HELP = {
  total: {
    term: 'Gift cards sold',
    text: 'Gift cards sold = salon gift cards + Shopify gift cards.',
    note: 'Counted when sold, not when used to pay.',
  },
  salons: {
    term: 'Salons',
    text: 'Salons =gift certificates, GiveX cards and vouchers sold at the salon counter.',
  },
  online: {
    term: 'Shopify (online)',
    text: 'Shopify (online) = Beauty Gift Cards bought on the Ella Baché website.',
  },
}
