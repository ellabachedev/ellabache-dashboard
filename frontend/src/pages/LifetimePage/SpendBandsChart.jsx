import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatPercent } from '../../utils/format.js'

// Columns per spend band: share of customers (blue) next to share of all spend (orange).
// Shows at a glance that a few big spenders bring most of the money.
// bands: the API's spend bands, lowest first.
export default function SpendBandsChart({ bands }) {
  // useCallback: the chart only redraws when the data changes (or the theme, inside EChart).
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 8, top: 16, bottom: 0, containLabel: true },
      xAxis: {
        type: 'category',
        data: bands.map((b) => b.label),
        axisLine: { lineStyle: { color: c.grid } },
        axisTick: { show: false },
        axisLabel: { color: c.subtle, fontSize: 11, margin: 10, interval: 0, hideOverlap: true },
      },
      yAxis: {
        type: 'value',
        min: 0, // bars start at zero
        splitNumber: 4,
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => formatPercent(v, 0) },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(c),
        formatter: ([point]) => {
          const band = bands[point.dataIndex]
          return `<div style="font-weight:600;margin-bottom:4px">Spent ${band.label} in total</div>
            <div>${formatCount(band.customers)} customers <b style="margin-left:8px">${formatPercent(band.customer_share)}</b></div>
            <div>Share of all spend <b style="margin-left:8px">${formatPercent(band.sales_share)}</b></div>`
        },
      },
      series: [
        {
          name: 'Share of customers',
          type: 'bar',
          data: bands.map((b) => b.customer_share),
          barMaxWidth: 22,
          itemStyle: { color: c.series[0], borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'Share of spend',
          type: 'bar',
          data: bands.map((b) => b.sales_share),
          barMaxWidth: 22,
          itemStyle: { color: c.series[1], borderRadius: [4, 4, 0, 0] },
        },
      ],
    }),
    [bands],
  )

  return (
    <div>
      {/* Legend in HTML (palette colours 1 and 2) */}
      <div className="mb-3 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-1)]" /> Share of customers
        </span>
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-2)]" /> Share of spend
        </span>
      </div>
      <EChart buildOption={buildOption} height={240} ariaLabel="Customers and spend by total spend band" />
      <ul className="sr-only">
        {bands.map((b) => (
          <li key={b.label}>
            Spent {b.label}: {formatPercent(b.customer_share)} of customers, {formatPercent(b.sales_share)} of spend
          </li>
        ))}
      </ul>
    </div>
  )
}
