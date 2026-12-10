import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMoney, formatMoneyAxis, formatMonth } from '../../utils/format.js'
import { monthAxis } from '../../utils/monthAxis.js'

// Stacked columns per month: Google Ads (blue) under Meta Ads (orange), so the height is the total;
// a dashed line marks last year's total for the same month.
const PARTS = [
  {
    key: 'google',
    label: 'Google Ads',
    colour: (c) => c.series[0],
    swatch: 'bg-[var(--eb-chart-1)]',
  },
  {
    key: 'meta',
    label: 'Meta Ads',
    colour: (c) => c.series[1],
    swatch: 'bg-[var(--eb-chart-2)]',
  },
]

export default function AdSpendChart({ months }) {
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 8, top: 16, bottom: 0, containLabel: true },
      xAxis: monthAxis(
        months.map((row) => row.month),
        c,
      ),
      yAxis: {
        type: 'value',
        min: 0,
        splitNumber: 4,
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: {
          color: c.subtle,
          fontSize: 11,
          formatter: formatMoneyAxis,
        },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(c),
        formatter: (points) => {
          const row = months[points[0].dataIndex]
          const lines = PARTS.map(
            (p) => `<div>${p.label} <b style="margin-left:8px">${formatMoney(row[p.key])}</b></div>`,
          )
          const lastYear = `<div style="opacity:.75;margin-top:4px">Same ${row.to_date ? 'days' : 'month'} last year: ${formatMoney(row.total_last_year)}</div>`
          return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}: ${formatMoney(row.total)}</div>${lines.join('')}${lastYear}`
        },
      },
      series: [
        ...PARTS.map((part, index) => ({
          name: part.label,
          type: 'bar',
          stack: 'spend',
          barMaxWidth: 34,
          data: months.map((row) => row[part.key]),
          // Round only the top of the stack
          itemStyle: {
            color: part.colour(c),
            borderRadius: index === PARTS.length - 1 ? [4, 4, 0, 0] : 0,
          },
        })),
        // Last year's total for the same month (same days for a month in progress), as a dashed line
        {
          name: 'Last year',
          type: 'line',
          data: months.map((row) => row.total_last_year),
          symbol: 'circle',
          symbolSize: 6,
          lineStyle: {
            color: c.heading,
            width: 1.5,
            type: 'dashed',
            opacity: 0.6,
          },
          itemStyle: { color: c.heading, opacity: 0.7 },
          z: 3,
        },
      ],
    }),
    [months],
  )

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
        {PARTS.map((p) => (
          <span
            key={p.key}
            className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium"
          >
            <span className={`h-2.5 w-2.5 rounded-sm ${p.swatch}`} /> {p.label}
          </span>
        ))}
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="w-4 border-t-2 border-dashed border-heading opacity-60" /> Total last year
        </span>
      </div>
      <EChart buildOption={buildOption} height={220} ariaLabel="Ad spend per month, Google Ads and Meta Ads" />
      <ul className="sr-only">
        {months.map((row) => (
          <li key={row.month}>
            {formatMonth(row.month)}: Google Ads {formatMoney(row.google)}, Meta Ads {formatMoney(row.meta)}
          </li>
        ))}
      </ul>
    </div>
  )
}
