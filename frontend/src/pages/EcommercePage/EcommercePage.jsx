import FilterBar from '../../components/FilterBar.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { ONE_YEAR_DAYS, toIsoDate } from '../../utils/dates.js'
import { DEFAULT_PRESET, SHOPIFY_TAG, STORE_CARDS } from './ecommerceConfig.js'
import KpiSection from './KpiSection.jsx'
import MonthlyPerformance from './MonthlyPerformance.jsx'
import { STORE_HELP } from './metricHelp.js'
import CustomerTypesSection from './CustomerTypesSection.jsx'
import StoreFunnelSection from './StoreFunnelSection.jsx'
import { useCustomerTypes, useFunnel, useMonthly, useStore } from './useEcommerce.js'

// Online – Online store (Shopify + BigQuery): store performance, month by month, new vs returning
// customers. Online bookings, Traffic sources and Ads have their own pages (owner, 10 Dec 2026),
// so this page only waits for its own reports. Each section loads on its own.
export default function EcommercePage() {
  const { filters, setDateRange, clearChoices } = useFilters([], {
    defaultPreset: DEFAULT_PRESET,
  })
  const store = useStore(filters)
  const funnel = useFunnel(filters)
  const monthly = useMonthly(filters)
  const customerTypes = useCustomerTypes(filters)
  // Every section uses the same dates; take them from the first answer that has them.
  const first = [store, monthly, customerTypes].find((q) => q.data?.period)?.data
  const period = first?.period

  return (
    <>
      <PageHeader
        section="Online"
        title="Online store"
        subtitle="How the online store (Shopify) is doing: sales, orders, visit to purchase and new vs returning customers."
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
          <StoreFunnelSection query={funnel} />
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
