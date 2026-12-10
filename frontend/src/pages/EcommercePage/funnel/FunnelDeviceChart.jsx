import { useCallback } from 'react'
import ChartLegend from '../../../components/ChartLegend.jsx'
import EChart from '../../../components/EChart.jsx'
import { tooltipStyle } from '../../../theme/chartColors.js'
import { formatCount, formatPercent } from '../../../utils/format.js'

// Per device, two bars side by side: share of visits that added to cart and share that bought.
// Biggest device on top; the number sits at the end of each bar. rows: API device group rows.
const BARS = [
  { field: 'cart_rate', label: 'Added to cart', colour: 0 },
  { field: 'bought_rate', label: 'Bought', colour: 2 },
]

export default function FunnelDeviceChart({ rows }) {
  // Devices with almost no visits ("Other") add nothing but noise
  const shown = rows.filter((r) => r.key !== 'other').reverse()
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 48, top: 4, bottom: 0, containLabel: true },
      xAxis: { type: 'value', show: false, min: 0 },
      yAxis: {
        type: 'category',
        data: shown.map((r) => r.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: c.label, fontSize: 12, fontWeight: 500 },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(c),
        formatter: (points) => {
          const r = shown[points[0].dataIndex]
          return `<div style="font-weight:600;margin-bottom:4px">${r.label}: ${formatCount(r.rates.visits)} visits (${formatPercent(r.share_of_visits, 0)})</div>
            ${BARS.map((b) => `<div style="display:flex;justify-content:space-between;gap:16px"><span>${b.label}</span><b>${formatPercent(r.rates[b.field], 1)}</b></div>`).join('')}`
        },
      },
      series: BARS.map((bar) => ({
        name: bar.label,
        type: 'bar',
        barWidth: 12,
        barGap: '40%',
        data: shown.map((r) => r.rates[bar.field]),
        itemStyle: { color: c.series[bar.colour], borderRadius: [0, 4, 4, 0] },
        label: {
          show: true,
          position: 'right',
          color: c.heading,
          fontSize: 11,
          fontWeight: 600,
          formatter: (p) => formatPercent(p.value, 1),
        },
      })),
    }),
    [shown],
  )

  return (
    <div>
      <ChartLegend
        items={BARS.map((b) => ({
          key: b.field,
          label: `${b.label} (% of visits)`,
          colour: `var(--eb-chart-${b.colour + 1})`,
        }))}
      />
      <EChart buildOption={buildOption} height={240} ariaLabel="Add to cart and buying rate by device" />
      <ul className="sr-only">
        {shown.map((r) => (
          <li key={r.key}>
            {r.label}: {formatPercent(r.rates.cart_rate, 1)} added to cart, {formatPercent(r.rates.bought_rate, 1)}{' '}
            bought
          </li>
        ))}
      </ul>
    </div>
  )
}
