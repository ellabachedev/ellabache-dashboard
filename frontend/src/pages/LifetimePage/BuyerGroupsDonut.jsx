import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatMoneyWhole, formatPercent } from '../../utils/format.js'
import { GROUP_LABELS, ZERO_SPEND_LABEL } from './lifetimeConfig.js'

// The slices: Salons only / Shopify only / both, then "$0 spend" in grey, so they add up to 100%.
// slot = colour number; slot null = grey.
function slicesFrom(data) {
  const groups = data.groups.map((g, index) => ({
    key: g.group,
    label: GROUP_LABELS[g.group],
    customers: g.customers,
    share: g.customer_share,
    avgValue: g.avg_value,
    slot: index,
  }))
  const zero = {
    key: 'zero',
    label: ZERO_SPEND_LABEL,
    customers: data.zero_spend_customers,
    share: data.zero_spend_share,
    avgValue: 0,
    slot: null,
  }
  return data.zero_spend_customers > 0 ? [...groups, zero] : groups
}

const dotColour = (s) => (s.slot === null ? 'var(--eb-chart-muted)' : `var(--eb-chart-${s.slot + 1})`)

// Where customers buy, as a donut: each slice = share of everyone who ever bought; the hole holds the
// total. A "donut" is a pie chart with a hole. The legend beside it also gives each group's average
// spend, and doubles as the readable list of values for screen readers.
export default function BuyerGroupsDonut({ data }) {
  const slices = slicesFrom(data)

  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(c),
        formatter: (p) =>
          `<div style="font-weight:600">${p.name}</div>${formatCount(p.value)} customers · ${formatPercent(p.data.share, 1)}`,
      },
      series: [
        {
          type: 'pie',
          radius: ['62%', '88%'],
          padAngle: 2,
          itemStyle: { borderRadius: 6 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 4 },
          data: slices.map((s) => ({
            name: s.label,
            value: s.customers,
            share: s.share,
            itemStyle: { color: s.slot === null ? c.muted : c.series[s.slot] },
          })),
        },
      ],
    }),
    [slices],
  )

  // Donut on top, table underneath: the panel is narrow (2 of 5 columns)
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative h-44 w-44 shrink-0">
        <EChart buildOption={buildOption} height={176} ariaLabel="Share of customers by where they buy" />
        {/* Total in the hole of the donut */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-xl font-extrabold tracking-tight text-heading">
            {formatCount(data.summary.customers)}
          </span>
          <span className="text-xs text-subtle">customers</span>
        </div>
      </div>

      <table className="w-full text-[13px]">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-subtle">
            <th className="pb-2 text-left font-medium">Customers</th>
            <th className="pb-2 text-right font-medium">Share</th>
            <th className="pb-2 text-right font-medium">Avg value</th>
          </tr>
        </thead>
        <tbody>
          {slices.map((s) => (
            <tr key={s.key}>
              <td className="py-1.5">
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: dotColour(s) }} />
                  <span className="min-w-0 truncate text-body">{s.label}</span>
                </span>
              </td>
              <td className="py-1.5 text-right font-semibold tabular-nums text-heading">{formatPercent(s.share, 0)}</td>
              <td className="py-1.5 text-right tabular-nums text-subtle">
                {s.slot === null ? '—' : formatMoneyWhole(s.avgValue)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
