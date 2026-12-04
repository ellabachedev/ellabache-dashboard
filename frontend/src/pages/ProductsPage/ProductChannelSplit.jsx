import { ShoppingBag } from 'lucide-react'
import ChannelSplitCard from '../../components/ChannelSplitCard.jsx'
import { CHANNEL_HELP } from './metricHelp.js'
import { useProductChannelSplit } from './useProductsQueries.js'

// Product sales in salons vs Shopify (owner's choice, 4 Dec 2026), right under the
// "Product sales" cards. Same rows as those cards, so the total matches the hero number.
export default function ProductChannelSplit({ filters, scope }) {
  const query = useProductChannelSplit(filters)
  return (
    <ChannelSplitCard
      query={query}
      scope={scope}
      headline={{ label: 'Product sales', icon: ShoppingBag }}
      help={CHANNEL_HELP}
      emptyMessage="No product sales for these filters."
    />
  )
}
