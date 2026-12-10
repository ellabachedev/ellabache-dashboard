import { useCallback } from 'react'
import { tooltipStyle } from '../theme/chartColors.js'
import { formatMoney, formatMoneyShort, formatPercent } from '../utils/format.js'
import EChart from './EChart.jsx'

// Salons vs Shopify as a donut (a pie chart with a hole): each slice = that channel's share of the
// sales; the hole holds the total. slices: [{ key, label, value, slot }], slot = palette colour.
// The rows beside the donut (ChannelSplitCard) give the exact values, and the sr-only list below
// reads them out for screen readers.
export default function SalesChannelDonut({ slices, total }) {
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      tooltip: {
        trigger: 'item',
        ...tooltipStyle(c),
        formatter: (p) =>
          `<div style="font-weight:600">${p.name}</div>${formatMoney(p.value)} · ${formatPercent(p.percent / 100, 0)}`,
      },
      series: [
        {
          type: 'pie',
          radius: ['64%', '90%'],
          padAngle: 2,
          itemStyle: { borderRadius: 6 },
          label: { show: false },
          emphasis: { scale: true, scaleSize: 4 },
          // Negative totals (refunds bigger than sales) cannot be a slice.
          data: slices.map((s) => ({
            name: s.label,
            value: Math.max(0, s.value ?? 0),
            itemStyle: { color: c.series[s.slot] },
          })),
        },
      ],
    }),
    [slices],
  )

  return (
    <div className="relative h-40 w-40 shrink-0">
      <EChart buildOption={buildOption} height={160} ariaLabel="Share of sales: Salons vs Shopify" />
      {/* Total in the hole of the donut */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-lg font-extrabold tracking-tight text-heading">
          {formatMoneyShort(total)}
        </span>
        <span className="text-[11px] text-subtle">total</span>
      </div>
      <ul className="sr-only">
        {slices.map((s) => (
          <li key={s.key}>
            {s.label}: {formatMoney(s.value)}
          </li>
        ))}
      </ul>
    </div>
  )
}
