import StaleWarning from '../../components/DataUpdated.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { SHOPIFY_TAG } from './ecommerceConfig.js'
import { FunnelCard, FunnelDeviceCard, FunnelGroupsCard, FunnelTrendCard } from './funnel/FunnelCards.jsx'

// "Visit to purchase" (Shopify, visits by people). Layout, same grid as the other sections:
// the funnel (3/5) beside By device (2/5); each step month by month (full width); then the table.
// filters: page dates + country (the funnel card loads its own data); details: useFunnelDetails().
export default function StoreFunnelSection({ filters, details }) {
  return (
    <section>
      <SectionTitle
        title="Visit to purchase"
        note="Of all visits to the online store, how many added to cart, started checkout and bought."
        tags={[SHOPIFY_TAG]}
      />
      <StaleWarning status={details.data?.status} className="mb-2.5" />
      <div className="space-y-4">
        <div className="grid gap-4 xl:grid-cols-5">
          <div className="min-w-0 xl:col-span-3">
            <FunnelCard filters={filters} />
          </div>
          <div className="min-w-0 xl:col-span-2">
            <FunnelDeviceCard query={details} />
          </div>
        </div>
        <FunnelTrendCard query={details} country={filters.country} />
        <FunnelGroupsCard query={details} />
      </div>
    </section>
  )
}
