import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMonth } from '../../utils/format.js'
import { monthAxis } from '../../utils/monthAxis.js'

// Stacked columns per month: promoters (blue), passives (dark grey: the light "Others" grey
// disappears on glass), detractors (orange), so the
// height is the number of answers and the colours show the mix.
const PARTS = [
  { key: 'promoters', label: 'Promoters (9–10)', colour: (c) => c.series[0], swatch: 'bg-[var(--eb-chart-1)]' },
  { key: 'passives', label: 'Passives (7–8)', colour: (c) => c.subtle, swatch: 'bg-[var(--eb-subtle)]' },
  { key: 'detractors', label: 'Detractors (0–6)', colour: (c) => c.series[1], swatch: 'bg-[var(--eb-chart-2)]' },
]

export default function AnswersChart({ months }) {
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
          const lines = PARTS.map((p) => `<div>${p.label} <b style="margin-left:8px">${row[p.key]}</b></div>`)
          return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}: ${row.responses} answers</div>${lines.join('')}`
        },
      },
      series: PARTS.map((part, index) => ({
        name: part.label,
        type: 'bar',
        stack: 'answers',
        barMaxWidth: 26,
        data: months.map((row) => row[part.key]),
        // Round only the top of the stack
        itemStyle: { color: part.colour(c), borderRadius: index === PARTS.length - 1 ? [4, 4, 0, 0] : 0 },
      })),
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
      </div>
      <EChart buildOption={buildOption} height={220} ariaLabel="Answers per month by group" />
      <ul className="sr-only">
        {months.map((row) => (
          <li key={row.month}>
            {formatMonth(row.month)}: {row.promoters} promoters, {row.passives} passives, {row.detractors} detractors
          </li>
        ))}
      </ul>
    </div>
  )
}
