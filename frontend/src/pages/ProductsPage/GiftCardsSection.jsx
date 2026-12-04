import { Gift, Globe } from 'lucide-react'
import ChannelSplitCard from '../../components/ChannelSplitCard.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { GIFT_CARD_HELP } from './metricHelp.js'
import { useGiftCardsSold } from './useProductsQueries.js'

// Gift cards sold in salons vs Shopify (owner's choice, 4 Dec 2026). Aggregates only.
// Gift cards used to pay, and the Shopify card values, are for page 9 (Gift Products Performance).
// scope: the channels left in by the "Data source" filter.
export default function GiftCardsSection({ filters, scope }) {
  const query = useGiftCardsSold(filters)
  return (
    <section>
      <SectionTitle title="Gift cards sold" tags={[{ label: scope.label, icon: Globe }, SOURCE_TAG]} />
      <ChannelSplitCard
        query={query}
        scope={scope}
        headline={{ label: 'Gift cards sold', icon: Gift }}
        help={GIFT_CARD_HELP}
        emptyMessage="No gift cards sold for these filters."
      />
    </section>
  )
}
