import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import ChartLegend from '../../components/ChartLegend.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMoney, formatMoneyAxis, formatMonth } from '../../utils/format.js'
import { monthAxis, monthPointSize } from '../../utils/monthAxis.js'

// Stacked areas per month: brand (blue) at the bottom, non-brand (orange) on top, and sales with
// no campaign name (grey) last, so the top edge is all Google Ads sales. The month in progress
// is a hollow point. months: API `months`.
// line: 'dashed' and a darker grey for "No campaign name", so it stands out from the grid.
const PARTS = [
  {
    key: 'brand_sales',
    label: 'Brand search',
    colour: (c) => c.series[0],
    area: 0.35,
    swatch: 'h-2.5 w-2.5 rounded-full bg-[var(--eb-chart-1)]',
  },
  {
    key: 'non_brand_sales',
    label: 'Non-brand ads',
    colour: (c) => c.series[1],
    area: 0.35,
    swatch: 'h-2.5 w-2.5 rounded-full bg-[var(--eb-chart-2)]',
  },
  {
    key: 'unknown_sales',
    label: 'No campaign name',
    colour: (c) => c.subtle,
    area: 0.22,
    line: 'dashed',
    swatch: 'h-2.5 w-2.5 rounded-full border-2 border-dashed border-[var(--eb-subtle)] bg-[var(--eb-chart-muted)]',
  },
]

export default function PaidSearchSalesChart({ months }) {
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 12, top: 16, bottom: 0, containLabel: true },
      xAxis: {
        ...monthAxis(
          months.map((m) => m.month),
          c,
          {},
          6,
        ),
        boundaryGap: false,
      },
      yAxis: {
        type: 'value',
        min: 0,
        splitNumber: 4,
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.subtle, fontSize: 11, formatter: formatMoneyAxis },
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(c),
        formatter: (points) => {
          const m = months[points[0].dataIndex]
          const row = (label, value, style = '') =>
            `<div style="display:flex;justify-content:space-between;gap:16px;${style}"><span>${label}</span><b>${formatMoney(value)}</b></div>`
          const total = m.brand_sales + m.non_brand_sales + m.unknown_sales
          return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(m.month)}${m.to_date ? ' (to date)' : ''}</div>
            ${PARTS.map((p) => row(p.label, m[p.key])).join('')}
            ${row('All Google Ads sales', total, `border-top:1px solid ${c.grid};margin-top:4px;padding-top:4px`)}`
        },
      },
      series: PARTS.map((part) => {
        const colour = part.colour(c)
        return {
          name: part.label,
          type: 'line',
          stack: 'sales',
          smooth: 0.3,
          data: months.map((m) => ({
            value: m[part.key],
            symbol: m.to_date ? 'emptyCircle' : 'circle',
            symbolSize: m.to_date ? 7 : monthPointSize(months.length),
          })),
          lineStyle: { color: colour, width: part.line ? 2 : 1.5, type: part.line ?? 'solid' },
          itemStyle: { color: colour },
          areaStyle: { color: colour, opacity: part.area },
        }
      }),
    }),
    [months],
  )

  return (
    <div>
      <ChartLegend items={PARTS} />
      <EChart buildOption={buildOption} height={240} ariaLabel="Google Ads sales per month, brand vs non-brand" />
      <ul className="sr-only">
        {months.map((m) => (
          <li key={m.month}>
            {formatMonth(m.month)}
            {m.to_date ? ' (to date)' : ''}: brand {formatMoney(m.brand_sales)}, non-brand{' '}
            {formatMoney(m.non_brand_sales)}, no campaign name {formatMoney(m.unknown_sales)}
          </li>
        ))}
      </ul>
    </div>
  )
}
