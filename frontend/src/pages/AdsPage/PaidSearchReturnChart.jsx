import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import ChartLegend from '../../components/ChartLegend.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMoney, formatMonth } from '../../utils/format.js'
import { monthAxis, monthPointSize } from '../../utils/monthAxis.js'

// Return per $1 of ads per month: brand (blue, solid) vs non-brand (orange, dashed), with a dotted
// grey line at $1 where the ads only pay for themselves. Line style differs too, so it reads in
// greyscale. months: API `months` (the rates come from the backend).
const LINES = [
  {
    key: 'brand_return',
    label: 'Brand search',
    colour: (c) => c.series[0],
    type: 'solid',
    swatch: 'w-5 border-t-[2.5px] border-[var(--eb-chart-1)]',
  },
  {
    key: 'non_brand_return',
    label: 'Non-brand ads',
    colour: (c) => c.series[1],
    type: 'dashed',
    swatch: 'w-5 border-t-[2.5px] border-dashed border-[var(--eb-chart-2)]',
  },
]
// Break-even line: body-text grey and dashed, so it is visible but stays behind the data
const BREAK_EVEN = {
  key: 'break_even',
  label: 'Break-even ($1)',
  swatch: 'w-5 border-t-2 border-dashed border-[var(--eb-body)]',
}

export default function PaidSearchReturnChart({ months }) {
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 16, top: 20, bottom: 0, containLabel: true },
      xAxis: monthAxis(
        months.map((m) => m.month),
        c,
        {},
        6,
      ),
      yAxis: {
        type: 'value',
        min: 0,
        splitNumber: 4,
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => `$${v}` },
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(c),
        formatter: (points) => {
          const m = months[points[0].dataIndex]
          const row = (label, ret, sales, spend) =>
            `<div style="display:flex;justify-content:space-between;gap:16px"><span>${label}</span><b>${formatMoney(ret)}</b></div>
             <div style="opacity:.7;font-size:11px;margin-bottom:3px">${formatMoney(sales)} sales ÷ ${formatMoney(spend)} spend</div>`
          return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(m.month)}${m.to_date ? ' (to date)' : ''}</div>
            ${row('Brand search', m.brand_return, m.brand_sales, m.brand_spend)}
            ${row('Non-brand ads', m.non_brand_return, m.non_brand_sales, m.non_brand_spend)}`
        },
      },
      series: [
        ...LINES.map((line) => {
          const colour = line.colour(c)
          return {
            name: line.label,
            type: 'line',
            smooth: 0.25,
            connectNulls: false,
            data: months.map((m) => ({
              value: m[line.key],
              symbol: m.to_date ? 'emptyCircle' : 'circle',
              symbolSize: m.to_date ? 7 : monthPointSize(months.length) + 1,
            })),
            lineStyle: { color: colour, width: 2.5, type: line.type },
            itemStyle: { color: colour },
          }
        }),
        // Break-even: $1 back for every $1 spent
        {
          name: 'Break-even ($1)',
          type: 'line',
          silent: true,
          symbol: 'none',
          data: months.map(() => 1),
          z: 1,
          lineStyle: { color: c.label, width: 1.5, type: [5, 4], opacity: 0.7 },
          tooltip: { show: false },
        },
      ],
    }),
    [months],
  )

  return (
    <div>
      <ChartLegend items={[...LINES, BREAK_EVEN]} />
      <EChart
        buildOption={buildOption}
        height={240}
        ariaLabel="Return per $1 of Google Ads per month, brand vs non-brand"
      />
      <ul className="sr-only">
        {months.map((m) => (
          <li key={m.month}>
            {formatMonth(m.month)}
            {m.to_date ? ' (to date)' : ''}: brand {formatMoney(m.brand_return)} per $1, non-brand{' '}
            {formatMoney(m.non_brand_return)} per $1
          </li>
        ))}
      </ul>
    </div>
  )
}
