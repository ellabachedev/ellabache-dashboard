import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatDate, formatMoney } from '../../utils/format.js'

// "7 Dec" for the axis
const shortDay = (iso) => formatDate(iso).replace(/ \d{4}$/, '')

// Line chart: Shopify orders per day with a gift product (blue) and without one (purple, dashed), so
// marketing can see when offers started and what happened to orders. Tooltip adds both AOVs.
export default function GiftDailyChart({ days }) {
  // useCallback: the chart only redraws when the data changes (or the theme, inside EChart).
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 12, top: 16, bottom: 0, containLabel: true },
      xAxis: {
        type: 'category',
        data: days.map((d) => shortDay(d.day)),
        boundaryGap: false,
        axisLine: { lineStyle: { color: c.grid } },
        axisTick: { show: false },
        axisLabel: { color: c.subtle, fontSize: 11, margin: 12 },
      },
      yAxis: {
        type: 'value',
        min: 0, // start at zero so changes are not exaggerated
        splitNumber: 4,
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => formatCount(v) },
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(c),
        formatter: ([point]) => {
          const d = days[point.dataIndex]
          return `<div style="font-weight:600;margin-bottom:4px">${formatDate(d.day)}</div>
            <div>With a gift <b style="margin-left:8px">${formatCount(d.gift_orders)}</b>
              <span style="color:${c.label}"> · AOV ${formatMoney(d.gift_aov)}</span></div>
            <div>Without a gift <b style="margin-left:8px">${formatCount(d.other_orders)}</b>
              <span style="color:${c.label}"> · AOV ${formatMoney(d.other_aov)}</span></div>`
        },
      },
      series: [
        {
          name: 'Orders with a gift product',
          type: 'line',
          data: days.map((d) => d.gift_orders),
          symbol: 'circle',
          symbolSize: 4,
          lineStyle: { color: c.series[0], width: 2.5 },
          itemStyle: { color: c.series[0] },
        },
        {
          name: 'Orders without a gift product',
          type: 'line',
          data: days.map((d) => d.other_orders),
          symbol: 'circle',
          symbolSize: 4,
          lineStyle: { color: c.series[3], width: 2, type: [6, 4] },
          itemStyle: { color: c.series[3] },
        },
      ],
    }),
    [days],
  )

  return (
    <div>
      {/* Legend in HTML: colour plus line style, so it reads in greyscale too */}
      <div className="mb-3 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="h-0.5 w-5 rounded-full bg-[var(--eb-chart-1)]" /> Orders with a gift product
        </span>
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="w-5 border-t-2 border-dashed border-[var(--eb-chart-4)]" /> Orders without a gift product
        </span>
      </div>
      <EChart
        buildOption={buildOption}
        height={220}
        ariaLabel="Shopify orders per day with and without a free gift product (not gift cards)"
      />
      <ul className="sr-only">
        {days.map((d) => (
          <li key={d.day}>
            {formatDate(d.day)}: {formatCount(d.gift_orders)} with a gift product, {formatCount(d.other_orders)} without
          </li>
        ))}
      </ul>
    </div>
  )
}
