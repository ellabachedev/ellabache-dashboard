import { Gift, Percent, Receipt, ShoppingBag, Sparkles, Wallet } from 'lucide-react'
import InfoLabel from '../../components/InfoLabel.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { KpiSectionSkeleton } from '../../components/Skeleton.jsx'
import { ErrorBlock } from '../../components/StateViews.jsx'
import { formatCount, formatMoney, formatPercent } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { GIFTS_HELP } from './metricHelp.js'

// Score cards (key = API field in `kpis`).
const CARDS = [
  { key: 'gift_orders', tone: 'orders', label: 'Orders with a gift', icon: Receipt, format: formatCount },
  {
    key: 'gift_share',
    tone: 'rate',
    label: 'Share of Shopify orders',
    icon: Percent,
    format: (v) => formatPercent(v, 0),
  },
  { key: 'gift_sales', tone: 'sales', label: 'Gift order sales', icon: Wallet, format: formatMoney },
  { key: 'gift_aov', tone: 'rate', label: 'AOV with a gift', icon: ShoppingBag, format: formatMoney },
  { key: 'units_bonus_mini', tone: 'orders', label: 'Bonus Minis given', icon: Sparkles, format: formatCount },
  { key: 'units_gwp', tone: 'orders', label: 'GWPs given', icon: Gift, format: formatCount },
]

// "Orders with a gift spent 70% more ($257 vs $151 without a gift)": the AOV uplift from the API.
function UpliftHighlight({ kpis }) {
  const uplift = kpis.aov_uplift.value
  if (uplift === null || uplift === undefined) return null
  return (
    <div className="glass glass-capsule inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-0.5 rounded-2xl py-1 pr-3.5 pl-3 text-[0.8125rem] sm:rounded-full">
      <span className="text-heading">
        Orders with a gift spent{' '}
        <span className="font-display font-bold text-accent tabular-nums">{formatPercent(Math.abs(uplift), 0)}</span>{' '}
        {uplift >= 0 ? 'more' : 'less'}
      </span>
      <span className="text-xs text-subtle">
        {formatMoney(kpis.gift_aov.value)} vs{' '}
        <InfoLabel label={`${formatMoney(kpis.other_aov.value)} without a gift`} help={GIFTS_HELP.other_aov} />
      </span>
    </div>
  )
}

// Unit cards per gift type: hidden when the Gift type filter leaves that type out.
const UNIT_CARD_TYPE = { units_bonus_mini: 'Bonus Mini', units_gwp: 'GWP' }
// Full class names (Tailwind only keeps classes it can see written out in full)
const WIDE_COLUMNS = { 5: 'xl:grid-cols-5', 6: 'xl:grid-cols-6' }

// Score cards for the chosen dates, each against the same dates last year.
// giftTypes: the Gift type filter's choices ([] = all types).
export default function GiftKpis({ query, giftTypes = [] }) {
  if (query.isPending) return <KpiSectionSkeleton />
  if (query.isError) return <ErrorBlock error={query.error} onRetry={query.refetch} />
  const { kpis } = query.data
  const cards = CARDS.filter(
    (c) => !UNIT_CARD_TYPE[c.key] || !giftTypes.length || giftTypes.includes(UNIT_CARD_TYPE[c.key]),
  )
  const giftWords = giftTypes.length ? giftTypes.join(' or ') : 'Bonus Mini or GWP'
  return (
    <section>
      <SectionTitle
        title="Gift orders"
        note={`Shopify orders that got a free ${giftWords}, compared with the same dates last year.`}
        tags={[SOURCE_TAG]}
      >
        <UpliftHighlight kpis={kpis} />
      </SectionTitle>
      <KpiGrid className={`grid-cols-2 md:grid-cols-3 ${WIDE_COLUMNS[cards.length] ?? 'xl:grid-cols-6'}`}>
        {cards.map((card, index) => (
          <KpiCard
            key={card.key}
            delay={index * 100}
            label={card.label}
            help={GIFTS_HELP[card.key]}
            kpi={kpis[card.key]}
            format={card.format}
            icon={card.icon}
            tone={card.tone}
          />
        ))}
      </KpiGrid>
      {kpis.units_unclassified.value > 0 && (
        <p className="mt-3 text-xs text-subtle">
          {formatCount(kpis.units_unclassified.value)} gift units could not be typed (not in the gift list and no “GWP”
          / “Sample” / “Bonus” in the name); they count as gifts but not as Bonus Mini or GWP.
        </p>
      )}
    </section>
  )
}
