import ChannelSplitCard from '../../components/ChannelSplitCard.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { CHANNEL_HELP, GIFT_CARD_HELP } from './metricHelp.js'
import { useGiftCardsSold, useProductChannelSplit } from './useProductsQueries.js'

// "Sales by channel" (owner's choice, 4 Dec 2026): product sales and gift cards sold, each split
// into Salons and Shopify, side by side right after the KPI cards.
// Gift cards used to pay, and the Shopify card values, are for page 9 (Gift Products Performance).
export default function SalesByChannel({ filters, scope }) {
  const products = useProductChannelSplit(filters)
  const giftCards = useGiftCardsSold(filters)
  const both = scope.salons && scope.online

  return (
    <section>
      <SectionTitle
        title="Sales by channel"
        note={
          both
            ? 'Salons vs Shopify, compared with the same dates last year.'
            : `${scope.label} only (Data source filter).`
        }
        tags={[SOURCE_TAG]}
      />
      {/* Two panels side by side from large screens; stacked on smaller ones */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChannelSplitCard
          query={products}
          scope={scope}
          title="Product sales"
          help={CHANNEL_HELP}
          emptyMessage="No product sales for these filters."
        />
        <ChannelSplitCard
          query={giftCards}
          scope={scope}
          title="Gift cards sold"
          help={GIFT_CARD_HELP}
          emptyMessage="No gift cards sold for these filters."
        />
      </div>
    </section>
  )
}
