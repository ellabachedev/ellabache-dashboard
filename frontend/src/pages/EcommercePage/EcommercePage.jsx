import FilterBar from '../../components/FilterBar.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { useCountry } from '../../hooks/useCountry.js'
import { ONE_YEAR_DAYS, toIsoDate } from '../../utils/dates.js'
import { DEFAULT_PRESET, SHOPIFY_TAG, STORE_CARDS } from './ecommerceConfig.js'
import KpiSection from './KpiSection.jsx'
import MonthlyPerformance from './MonthlyPerformance.jsx'
import { STORE_HELP } from './metricHelp.js'
import CountrySwitch from './CountrySwitch.jsx'
import CustomerTypesSection from './CustomerTypesSection.jsx'
import StoreFunnelSection from './StoreFunnelSection.jsx'
import { useCustomerTypes, useFunnelDetails, useMonthly, useStore } from './useEcommerce.js'

// Online – Online store (Shopify + BigQuery): store performance, month by month, new vs returning
// customers. Online bookings, Traffic sources and Ads have their own pages (owner, 10 Dec 2026),
// so this page only waits for its own reports. Each section loads on its own.
export default function EcommercePage() {
  const { filters, setDateRange, clearChoices } = useFilters([], {
    defaultPreset: DEFAULT_PRESET,
  })
  const { country, chooseCountry } = useCountry()
  // Visits, the funnel and conversion rates follow the country switch; sales and orders do not.
  const visitFilters = { ...filters, country }
  const store = useStore(visitFilters)
  const funnelDetails = useFunnelDetails(visitFilters)
  const monthly = useMonthly(visitFilters)
  const customerTypes = useCustomerTypes(filters)
  // Every section uses the same dates; take them from the first answer that has them.
  const first = [store, monthly, customerTypes].find((q) => q.data?.period)?.data
  const period = first?.period

  return (
    <>
      <PageHeader
        section="Online"
        title="Online store performance"
        meta={
          <PeriodSummary
            period={period}
            status={first?.status}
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
            extra={<CountrySwitch value={country} onChange={chooseCountry} />}
          />
        </Reveal>

        <Reveal step={1}>
          <KpiSection
            title="Store performance"
            tags={[SHOPIFY_TAG]}
            query={store}
            cards={STORE_CARDS}
            help={STORE_HELP}
            columns="grid-cols-2 lg:grid-cols-5"
          />
        </Reveal>
        <Reveal step={2}>
          <StoreFunnelSection filters={visitFilters} details={funnelDetails} />
        </Reveal>
        <Reveal step={3}>
          <MonthlyPerformance query={monthly} />
        </Reveal>
        <Reveal step={4}>
          <CustomerTypesSection query={customerTypes} />
        </Reveal>
      </div>
    </>
  )
}
