import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatMonth } from '../../utils/format.js'

// Short axis label: "Oct 26"; a month still in progress gets a star ("Nov 26*").
const axisMonth = (row) => {
  const [year, month] = row.month.split('-').map(Number)
  const label = new Date(year, month - 1, 1).toLocaleDateString('en-AU', { month: 'short', year: '2-digit' })
  return row.to_date ? `${label}*` : label
}

// Line chart: one measure per month this year (navy) against the same month last year (grey, dashed).
// months: the API's month rows for one channel; measure: 'new_customers' | 'returning_customers' | 'customers'.
export default function TrendChart({ months, measure, label }) {
  // useCallback: the chart only redraws when the data changes (or the theme, inside EChart).
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 12, top: 16, bottom: 0, containLabel: true },
      xAxis: {
        type: 'category',
        data: months.map(axisMonth),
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
          const row = months[point.dataIndex]
          const kpi = row[measure]
          return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}</div>
            <div>${label} <b style="margin-left:8px">${formatCount(kpi.value)}</b></div>
            <div style="color:${c.label}">Same month last year ${formatCount(kpi.previous)}</div>`
        },
      },
      series: [
        {
          name: 'Same month last year',
          type: 'line',
          data: months.map((row) => row[measure].previous),
          symbol: 'none',
          lineStyle: { color: c.muted, width: 2, type: 'dashed' },
          itemStyle: { color: c.muted },
        },
        {
          name: label,
          type: 'line',
          // The month in progress is drawn as a hollow point: it is not a full month yet.
          data: months.map((row) => ({
            value: row[measure].value,
            symbol: row.to_date ? 'emptyCircle' : 'circle',
            symbolSize: row.to_date ? 8 : 5,
          })),
          lineStyle: { color: c.series[0], width: 2.5 },
          itemStyle: { color: c.series[0] },
        },
      ],
    }),
    [months, measure, label],
  )

  return (
    <div>
      {/* Legend in HTML: colour plus line style, so it reads in greyscale too */}
      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-body" aria-hidden="true">
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-5 rounded-full bg-accent" /> This year
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-chart-muted" /> Same month last year
        </span>
      </div>
      <EChart buildOption={buildOption} height={260} ariaLabel={`${label} per month, with last year`} />
      <ul className="sr-only">
        {months.map((row) => (
          <li key={row.month}>
            {formatMonth(row.month)}: {formatCount(row[measure].value)} (last year {formatCount(row[measure].previous)})
          </li>
        ))}
      </ul>
    </div>
  )
}
