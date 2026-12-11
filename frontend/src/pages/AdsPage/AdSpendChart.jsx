import { useCallback } from 'react'
import ChartLegend from '../../components/ChartLegend.jsx'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMoney, formatMoneyAxis, formatMonth } from '../../utils/format.js'
import { monthAxis } from '../../utils/monthAxis.js'

// Stacked columns per month: Google Ads (blue), Meta Ads (orange), then salon local ads (green, on
// top); a dashed line marks last year's all ad spend for the same month. The month in progress is drawn lighter
// (it is only "to date"). months: API `months`, always the last 13 months.
const LAST_YEAR = {
  key: 'last_year',
  label: 'All ads last year',
  swatch: 'w-4 border-t-2 border-dashed border-heading opacity-60',
}
const TO_DATE = { key: 'to_date', label: 'Lighter = month to date', colour: 'var(--eb-chart-1)', faded: true }

const PARTS = [
  {
    key: 'google',
    label: 'Google Ads',
    colour: (c) => c.series[0],
    swatch: 'h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-1)]',
  },
  {
    key: 'meta',
    label: 'Meta Ads',
    colour: (c) => c.series[1],
    swatch: 'h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-2)]',
  },
  {
    key: 'salon_local',
    label: 'Salon local ads',
    colour: (c) => c.series[2],
    swatch: 'h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-3)]',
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
          const lastYear = `<div style="opacity:.75;margin-top:4px">All ads, same ${row.to_date ? 'days' : 'month'} last year: ${formatMoney(row.all_ads_last_year)}</div>`
          return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}: ${formatMoney(row.all_ads)} all ads</div>${lines.join('')}${lastYear}`
        },
      },
      series: [
        ...PARTS.map((part, index) => ({
          name: part.label,
          type: 'bar',
          stack: 'spend',
          barMaxWidth: 34,
          data: months.map((row) => ({ value: row[part.key], itemStyle: row.to_date ? { opacity: 0.45 } : undefined })),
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
          data: months.map((row) => row.all_ads_last_year),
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
      <ChartLegend items={[...PARTS, LAST_YEAR, ...(months.some((m) => m.to_date) ? [TO_DATE] : [])]} />
      <EChart buildOption={buildOption} height={220} ariaLabel="Ad spend per month: Google Ads, Meta Ads and salon local ads" />
      <ul className="sr-only">
        {months.map((row) => (
          <li key={row.month}>
            {formatMonth(row.month)}
            {row.to_date ? ' (to date)' : ''}: Google Ads {formatMoney(row.google)}, Meta Ads {formatMoney(row.meta)},
            salon local ads {formatMoney(row.salon_local)}, all ads last year {formatMoney(row.all_ads_last_year)}
          </li>
        ))}
      </ul>
    </div>
  )
}
