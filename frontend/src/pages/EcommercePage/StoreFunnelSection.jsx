import { ArrowDown, ArrowRight } from 'lucide-react'
import { Fragment } from 'react'
import ChangeChip from '../../components/ChangeChip.jsx'
import StaleWarning from '../../components/DataUpdated.jsx'
import InfoLabel from '../../components/InfoLabel.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { KpiCardsSkeleton } from '../../components/Skeleton.jsx'
import { ErrorBlock } from '../../components/StateViews.jsx'
import { formatCount, formatPercent } from '../../utils/format.js'
import { FUNNEL_ICONS, FUNNEL_VERBS, SHOPIFY_TAG, sharePoints } from './ecommerceConfig.js'
import { FUNNEL_HELP } from './metricHelp.js'

// "Visit to purchase" (Shopify): four step cards (visits → cart → checkout → bought), each with its
// count, its share of all visits and the change vs last year. Between two steps a link says how many
// went on and how many left; the step where the largest share leaves is marked "Biggest drop".
// Side by side on wide screens, one under the other on phones. All numbers come from the API.
export default function StoreFunnelSection({ query }) {
  const data = query.data
  return (
    <section>
      <SectionTitle
        title="Visit to purchase"
        note="Of all visits to the online store, how many added to cart, started checkout and bought."
        tags={[SHOPIFY_TAG]}
      />
      <StaleWarning status={data?.status} className="mb-2.5" />
      {query.isError && <ErrorBlock error={query.error} onRetry={query.refetch} />}
      {query.isPending && <KpiCardsSkeleton count={4} className="grid-cols-2 xl:grid-cols-4" />}
      {data && (
        <ol className="kpi-grid flex flex-col gap-2 xl:flex-row xl:items-stretch xl:gap-0">
          {data.steps.map((step, i) => (
            <Fragment key={step.key}>
              {i > 0 && <StepLink step={step} biggest={step.key === data.biggest_drop} />}
              <StepCard step={step} index={i} />
            </Fragment>
          ))}
        </ol>
      )}
    </section>
  )
}

function StepCard({ step, index }) {
  const Icon = FUNNEL_ICONS[step.key]
  const tone = step.key === 'purchase' ? 'rate' : step.key === 'visits' ? 'customers' : 'orders'
  return (
    <li className="card-surface card-hover min-w-0 flex-1 p-3 sm:p-4" data-tone={tone}>
      <div className="flex items-start gap-2.5 text-[0.8125rem] font-medium leading-5 text-body">
        <span className="ios-icon" aria-hidden="true">
          <Icon size={15} strokeWidth={2.1} />
        </span>
        <span className="pt-1">
          <span className="tabular mr-1.5 text-subtle">{index + 1}.</span>
          <InfoLabel label={step.label} help={FUNNEL_HELP[step.key]} />
        </span>
      </div>
      <p className="mt-2 font-display text-xl font-bold tracking-[-0.015em] text-heading sm:text-2xl">
        {formatCount(step.sessions.value)}
      </p>
      <p className="mt-0.5 text-xs text-subtle">
        {index === 0 ? 'all visits' : `${formatPercent(step.of_visits.value, 2)} of visits`}
      </p>
      <div className="mt-2">
        {index === 0 ? (
          <ChangeChip change={step.sessions.change} previousText={`${formatCount(step.sessions.previous)} last year`} />
        ) : (
          <ChangeChip
            change={step.of_visits.change}
            formatRate={sharePoints}
            previousText={`${formatPercent(step.of_visits.previous, 2)} last year`}
          />
        )}
      </div>
    </li>
  )
}

// The link between two steps: "68.1% added to cart" and "2,585 left". Biggest drop = amber.
function StepLink({ step, biggest }) {
  const look = biggest ? 'bg-warning-subtle text-warning-ink' : 'text-body'
  return (
    <li
      aria-label={`${formatPercent(step.of_previous.value, 1)} ${FUNNEL_VERBS[step.key]}, ${formatCount(step.lost)} left`}
      className="flex items-center justify-center xl:w-28 xl:shrink-0 xl:flex-col"
    >
      <span
        className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs xl:flex-col xl:gap-0.5 xl:text-center ${look}`}
      >
        <ArrowDown size={14} aria-hidden="true" className="xl:hidden" />
        <ArrowRight size={14} aria-hidden="true" className="hidden xl:block" />
        <span>
          <b className="tabular font-semibold text-heading">{formatPercent(step.of_previous.value, 1)}</b>{' '}
          {FUNNEL_VERBS[step.key]}
        </span>
        <span className="tabular text-danger-ink">{formatCount(step.lost)} left</span>
        {biggest && <span className="font-semibold">Biggest drop</span>}
      </span>
    </li>
  )
}
