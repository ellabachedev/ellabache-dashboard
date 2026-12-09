import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMonth } from '../../utils/format.js'
import { formatScore } from './npsConfig.js'

// Short axis label: "Oct 26".
const axisMonth = (row) => {
  const [month, year] = formatMonth(row.month).split(' ')
  return `${month} ${year.slice(2)}`
}

// NPS each month (blue, solid) against the same month last year (purple, dashed), like the
// other pages' month charts. A month with no answers leaves a gap; a part month is a hollow point.
export default function NpsScoreChart({ months }) {
  const buildOption = useCallback(
    (c) => {
      const scores = months.flatMap((m) => [m.nps, m.nps_last_year]).filter((v) => v !== null)
      return {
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
          // From 0 (or below, if a score is negative) to the top score of 100
          min: Math.min(0, ...scores),
          max: 100,
          splitNumber: 4,
          splitLine: { lineStyle: { color: c.grid } },
          axisLabel: { color: c.subtle, fontSize: 11 },
        },
        tooltip: {
          trigger: 'axis',
          ...tooltipStyle(c),
          formatter: ([point]) => {
            const row = months[point.dataIndex]
            return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}</div>
              <div>NPS <b style="margin-left:8px">${formatScore(row.nps)}</b> <span style="color:${c.label}">from ${row.responses} answers</span></div>
              <div style="color:${c.label}">Same month last year ${formatScore(row.nps_last_year)} (${row.responses_last_year} answers)</div>`
          },
        },
        series: [
          {
            name: 'Same month last year',
            type: 'line',
            data: months.map((row) => row.nps_last_year),
            symbol: 'circle',
            symbolSize: 4,
            lineStyle: { color: c.series[3], width: 2, type: [6, 4] },
            itemStyle: { color: c.series[3] },
          },
          {
            name: 'NPS',
            type: 'line',
            data: months.map((row) => ({
              value: row.nps,
              symbol: row.to_date ? 'emptyCircle' : 'circle',
              symbolSize: row.to_date ? 8 : 5,
            })),
            label: { show: months.length <= 18, position: 'top', color: c.label, fontSize: 10 },
            lineStyle: { color: c.series[0], width: 2.5 },
            itemStyle: { color: c.series[0] },
          },
        ],
      }
    },
    [months],
  )

  return (
    <div>
      {/* Legend in HTML: colour plus line style, so it reads in greyscale too */}
      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-body" aria-hidden="true">
        <span className="inline-flex items-center gap-2">
          <span className="h-0.5 w-5 rounded-full bg-[var(--eb-chart-1)]" /> NPS
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 border-t-2 border-dashed border-[var(--eb-chart-4)]" /> Same month last year
        </span>
      </div>
      <EChart buildOption={buildOption} height={220} ariaLabel="NPS per month, with last year" />
      <ul className="sr-only">
        {months.map((row) => (
          <li key={row.month}>
            {formatMonth(row.month)}: NPS {formatScore(row.nps)} from {row.responses} answers (last year{' '}
            {formatScore(row.nps_last_year)})
          </li>
        ))}
      </ul>
    </div>
  )
}
