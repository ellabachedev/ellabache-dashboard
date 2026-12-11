import FilterBar from '../../components/FilterBar.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { ONE_YEAR_DAYS, toIsoDate } from '../../utils/dates.js'
import AdCampaignsSection from './AdCampaignsSection.jsx'
import AdReturnSection from './AdReturnSection.jsx'
import AdSpendSection from './AdSpendSection.jsx'
import PaidSearchSection from './PaidSearchSection.jsx'
import { DEFAULT_PRESET } from './adsConfig.js'
import { useAdEfficiency, useAdSpend, usePaidSearch } from './useAds.js'
import { ADS_TABS, useAdsTab } from './useAdsTab.js'

// Online – Ads: Google Ads and Meta Ads spend (BigQuery, Hevo) and what that spend brought back
// (Shopify sales and orders, Google Analytics channel sales). Split from the Online store page
// (owner, 10 Dec 2026). Three parts, picked from the sidebar submenu (11 Dec 2026, the page was too
// long): Overview (what we spent → what it brought back), Search (brand vs non-brand) and Campaigns.
// Each part loads only its own data; ad spend always loads, because the dates and "Updated" line
// under the title come from it.
export default function AdsPage() {
  const { filters, setDateRange, clearChoices } = useFilters([], { defaultPreset: DEFAULT_PRESET })
  const { tab } = useAdsTab()
  const spend = useAdSpend(filters)
  const efficiency = useAdEfficiency(filters, tab === 'overview')
  const paidSearch = usePaidSearch(filters, tab === 'search')
  const first = [spend, efficiency].find((q) => q.data)?.data
  const period = first?.period

  return (
    <>
      <PageHeader
        section="Online"
        title="Ad performance"
        subPage={ADS_TABS.find((t) => t.value === tab).label}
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

        {tab === 'overview' && (
          <>
            <Reveal step={1}>
              <AdSpendSection spend={spend} />
            </Reveal>
            <Reveal step={2}>
              <AdReturnSection query={efficiency} />
            </Reveal>
          </>
        )}
        {tab === 'search' && (
          <Reveal step={1}>
            <PaidSearchSection query={paidSearch} />
          </Reveal>
        )}
        {tab === 'campaigns' && (
          <Reveal step={1}>
            <AdCampaignsSection filters={filters} />
          </Reveal>
        )}
      </div>
    </>
  )
}
