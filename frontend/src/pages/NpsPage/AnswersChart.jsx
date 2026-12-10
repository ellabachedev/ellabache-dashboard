import { useCallback } from 'react'
import ChartLegend from '../../components/ChartLegend.jsx'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMonth } from '../../utils/format.js'
import { monthAxis } from '../../utils/monthAxis.js'

// How many people answered each month (columns) against the same month last year (dashed line).
// Faded columns = fewer than 20 answers, where the month's score is shaky.
export default function AnswersChart({ months }) {
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 8, top: 16, bottom: 0, containLabel: true },
      xAxis: monthAxis(
        months.map((row) => row.month),
        c,
        {},
        7,
      ),
      yAxis: {
        type: 'value',
        min: 0,
        minInterval: 1,
        splitNumber: 4,
        splitLine: { lineStyle: { color: c.grid } },
        axisLabel: { color: c.subtle, fontSize: 11 },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(c),
        formatter: (points) => {
          const row = months[points[0].dataIndex]
          const small = row.small_sample ? `<div style="color:${c.label}">Small sample (under 20)</div>` : ''
          return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}</div>
            <div>Answers <b style="margin-left:6px">${row.responses}</b></div>
            <div style="color:${c.label}">Same month last year ${row.responses_last_year}</div>${small}`
        },
      },
      series: [
        {
          name: 'Answers',
          type: 'bar',
          barMaxWidth: 24,
          data: months.map((row) => ({
            value: row.responses,
            itemStyle: { opacity: row.small_sample ? 0.4 : 1 },
          })),
          itemStyle: { color: c.accent, borderRadius: [4, 4, 0, 0] },
        },
        {
          name: 'Same month last year',
          type: 'line',
          data: months.map((row) => row.responses_last_year),
          symbol: 'circle',
          symbolSize: 4,
          lineStyle: { color: c.series[3], width: 2, type: [6, 4] },
          itemStyle: { color: c.series[3] },
        },
      ],
    }),
    [months],
  )

  return (
    <div>
      <ChartLegend
        items={[
          { key: 'now', label: 'Answers', colour: 'var(--eb-accent)' },
          {
            key: 'before',
            label: 'Last year',
            swatch: 'w-5 border-t-2 border-dashed border-[var(--eb-chart-4)]',
          },
        ]}
      />
      <EChart buildOption={buildOption} height={260} ariaLabel="Answers per month, with last year" />
      <ul className="sr-only">
        {months.map((row) => (
          <li key={row.month}>
            {formatMonth(row.month)}: {row.responses} answers (last year {row.responses_last_year})
          </li>
        ))}
      </ul>
    </div>
  )
}
