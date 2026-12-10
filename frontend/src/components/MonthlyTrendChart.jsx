import { useCallback } from 'react'
import EChart from './EChart.jsx'
import { tooltipStyle } from '../theme/chartColors.js'
import { formatCount, formatMonth } from '../utils/format.js'
import { monthAxis, monthPointSize } from '../utils/monthAxis.js'

// Short axis label: "Oct 26" (same three-letter month names as the rest of the dashboard).
// Line chart: one measure per month this year (blue, solid) against the same month last year
// (purple, dashed).
// months: the API's month rows for one channel; measure: 'new_customers' | 'returning_customers' | 'customers'.
// format / axisFormat (optional): how values are written, e.g. formatMoney (default: counts).
export default function MonthlyTrendChart({ months, measure, label, format = formatCount, axisFormat = format }) {
  // useCallback: the chart only redraws when the data changes (or the theme, inside EChart).
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 12, top: 16, bottom: 0, containLabel: true },
      xAxis: monthAxis(
        months.map((row) => row.month),
        c,
        { boundaryGap: false },
      ),
      yAxis: {
        type: 'value',
        min: 0, // start at zero so changes are not exaggerated
        splitNumber: 4,
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => axisFormat(v) },
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(c),
        formatter: ([point]) => {
          const row = months[point.dataIndex]
          const kpi = row[measure]
          return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}</div>
            <div>${label} <b style="margin-left:8px">${format(kpi.value)}</b></div>
            <div style="color:${c.label}">Same ${row.to_date ? 'days' : 'month'} last year ${format(kpi.previous)}</div>`
        },
      },
      series: [
        {
          name: 'Same month last year',
          type: 'line',
          data: months.map((row) => row[measure].previous),
          // Palette colour 4 (purple), dashed (owner's choice, 4 Dec 2026: grey was too faint on
          // glass, then orange was not wanted; green is kept for "good" changes). Dashed + different
          // colour, so it also reads in greyscale.
          symbol: 'circle',
          symbolSize: 4,
          lineStyle: { color: c.series[3], width: 2, type: [6, 4] },
          itemStyle: { color: c.series[3] },
        },
        {
          name: label,
          type: 'line',
          // The month in progress is drawn as a hollow point: it is not a full month yet.
          data: months.map((row) => ({
            value: row[measure].value,
            symbol: row.to_date ? 'emptyCircle' : 'circle',
            symbolSize: row.to_date ? 8 : monthPointSize(months.length),
          })),
          lineStyle: { color: c.series[0], width: 2.5 },
          itemStyle: { color: c.series[0] },
        },
      ],
    }),
    [months, measure, label, format, axisFormat],
  )

  return (
    <div>
      {/* Legend in HTML: colour plus line style, so it reads in greyscale too */}
      <div className="mb-3 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
        {/* Same colours as the lines: palette colours 1 and 4 (theme/tokens.css) */}
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="h-0.5 w-5 rounded-full bg-[var(--eb-chart-1)]" /> This year
        </span>
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="w-5 border-t-2 border-dashed border-[var(--eb-chart-4)]" /> Same month last year
        </span>
      </div>
      <EChart buildOption={buildOption} height={220} ariaLabel={`${label} per month, with last year`} />
      <ul className="sr-only">
        {months.map((row) => (
          <li key={row.month}>
            {formatMonth(row.month)}: {format(row[measure].value)} (last year {format(row[measure].previous)})
          </li>
        ))}
      </ul>
    </div>
  )
}
