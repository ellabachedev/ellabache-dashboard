import FilterBar from '../../components/FilterBar.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { ONE_YEAR_DAYS, toIsoDate } from '../../utils/dates.js'
import AdCampaignsSection from './AdCampaignsSection.jsx'
import AdSpendSection from './AdSpendSection.jsx'
import PaidSearchSection from './PaidSearchSection.jsx'
import { DEFAULT_PRESET } from './adsConfig.js'
import { useAdEfficiency, useAdSpend, usePaidSearch } from './useAds.js'

// Online – Ads: Google Ads and Meta Ads spend (BigQuery, Hevo) and what that spend brought back
// (Shopify sales and orders, Google Analytics channel sales). Split from the Online store page
// (owner, 10 Dec 2026) so each can grow on its own.
export default function AdsPage() {
  const { filters, setDateRange, clearChoices } = useFilters([], { defaultPreset: DEFAULT_PRESET })
  const spend = useAdSpend(filters)
  const efficiency = useAdEfficiency(filters)
  const paidSearch = usePaidSearch(filters)
  const first = [spend, efficiency].find((q) => q.data)?.data
  const period = first?.period

  return (
    <>
      <PageHeader
        section="Online"
        title="Ads"
        subtitle="What we spend on Google Ads and Meta Ads, and what that spend brings back."
        meta={
          <PeriodSummary
            period={period}
            status={spend.data?.status}
            toDate={Boolean(period) && period.requested_end_date >= toIsoDate(new Date())}
          />
        }
      />

      <div className="space-y-10">
        <Reveal step={0}>
          <FilterBar
            filters={filters}
            fields={[]}
            onDateChange={setDateRange}
            onClear={clearChoices}
            maxDays={ONE_YEAR_DAYS}
          />
        </Reveal>

        <Reveal step={1}>
          <AdSpendSection spend={spend} efficiency={efficiency} />
        </Reveal>
        <Reveal step={2}>
          <PaidSearchSection query={paidSearch} />
        </Reveal>
        <Reveal step={3}>
          <AdCampaignsSection filters={filters} />
        </Reveal>
      </div>
    </>
  )
}
