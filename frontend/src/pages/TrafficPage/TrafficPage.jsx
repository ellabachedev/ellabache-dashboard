import FilterBar from '../../components/FilterBar.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import PeriodSummary from '../../components/PeriodSummary.jsx'
import Reveal from '../../components/Reveal.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { useFilters } from '../../hooks/useFilters.js'
import { ONE_YEAR_DAYS, toIsoDate } from '../../utils/dates.js'
import { DEFAULT_PRESET, GA4_TAG } from '../EcommercePage/ecommerceConfig.js'
import { useChannels, useTrafficSessions } from '../EcommercePage/useEcommerce.js'
import ChannelsPanel from './ChannelsPanel.jsx'
import SessionsSection from './SessionsSection.jsx'
import { COUNTRIES, useCountry } from './useCountry.js'

// Online – Traffic sources: where website visitors come from and what each channel brings
// (Google Analytics). Split from the Online store page (owner, 10 Dec 2026); more source
// reports can be added here.
export default function TrafficPage() {
  const { filters, setDateRange, clearChoices } = useFilters([], { defaultPreset: DEFAULT_PRESET })
  const { country, chooseCountry } = useCountry()
  // The country choice goes to the API with the dates (Australia by default)
  const channels = useChannels({ ...filters, country })
  const sessions = useTrafficSessions({ ...filters, country })
  const period = channels.data?.period

  return (
    <>
      <PageHeader
        section="Online"
        title="Traffic sources"
        subtitle="How many people visit the website each month, where they come from and what each channel brings."
        meta={
          <PeriodSummary
            period={period}
            status={channels.data?.status}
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
            extra={<SegmentedControl label="Country" options={COUNTRIES} value={country} onChange={chooseCountry} />}
          />
        </Reveal>
        <Reveal step={1}>
          <SessionsSection query={sessions} country={country} />
        </Reveal>
        <Reveal step={2}>
          <section>
            <SectionTitle title="Where visitors come from" tags={[GA4_TAG]} />
            <ChannelsPanel query={channels} />
          </section>
        </Reveal>
      </div>
    </>
  )
}
