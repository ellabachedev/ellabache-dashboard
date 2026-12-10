import { useCallback } from 'react'
import ChartLegend from '../../components/ChartLegend.jsx'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMonth } from '../../utils/format.js'
import { monthAxis } from '../../utils/monthAxis.js'
import { formatScore } from './npsConfig.js'

// The three answer groups, bottom to top. Colours: brand blue, grey, orange (not green / red,
// which mean good / bad change on this dashboard).
const PARTS = [
  { key: 'promoters', label: 'Promoters (9–10)', colour: (c) => c.series[0], css: 'var(--eb-chart-1)' },
  { key: 'passives', label: 'Passives (7–8)', colour: (c) => c.subtle, css: 'var(--eb-subtle)' },
  { key: 'detractors', label: 'Detractors (0–6)', colour: (c) => c.series[1], css: 'var(--eb-chart-2)' },
]

// Share of a month's answers in one group, 0–100 (null when nobody answered).
const share = (row, key) => (row.responses ? (row[key] / row.responses) * 100 : null)
const pct = (value) => `${Math.round(value)}%`

// 100% stacked columns per month (the mix of promoters, passives and detractors) with the NPS
// score as a line on the right-hand axis: you see the score and why it moved.
// Faded columns = fewer than 20 answers (small sample); a hollow point = month to date.
export default function NpsMixChart({ months }) {
  const buildOption = useCallback(
    (c) => {
      const scores = months.map((m) => m.nps).filter((v) => v !== null)
      // Right axis from 0 (or lower, in 25s, if a score is negative) to 100
      const npsMin = Math.min(0, Math.floor(Math.min(...scores, 0) / 25) * 25)
      return {
        textStyle: { fontFamily: c.font },
        grid: { left: 4, right: 4, top: 20, bottom: 0, containLabel: true },
        xAxis: monthAxis(
          months.map((row) => row.month),
          c,
        ),
        yAxis: [
          {
            type: 'value',
            min: 0,
            max: 100,
            interval: 25,
            splitLine: { lineStyle: { color: c.grid } },
            axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => `${v}%` },
          },
          {
            type: 'value',
            min: npsMin,
            max: 100,
            // Steps of 25, so the score lines up with the 0–100% grid on the left
            interval: 25,
            splitLine: { show: false },
            axisLabel: { color: c.subtle, fontSize: 11 },
          },
        ],
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          ...tooltipStyle(c),
          formatter: (points) => {
            const row = months[points[0].dataIndex]
            if (!row.responses) return `<b>${formatMonth(row.month)}</b><div>No answers</div>`
            const lines = PARTS.map(
              (p) =>
                `<div><span style="display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:6px;background:${p.colour(c)}"></span>${p.label} <b style="margin-left:6px">${row[p.key]}</b> <span style="color:${c.label}">(${pct(share(row, p.key))})</span></div>`,
            )
            const small = row.small_sample
              ? `<div style="color:${c.label};margin-top:4px">Small sample: one answer moves the score 5+ points</div>`
              : ''
            return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(row.month)}${row.to_date ? ' (to date)' : ''}</div>
              <div style="margin-bottom:4px">NPS <b style="margin-left:6px">${formatScore(row.nps)}</b> <span style="color:${c.label}">from ${row.responses} answers · last year ${formatScore(row.nps_last_year)}</span></div>
              ${lines.join('')}${small}`
          },
        },
        series: [
          ...PARTS.map((part, index) => ({
            name: part.label,
            type: 'bar',
            stack: 'mix',
            barMaxWidth: 30,
            data: months.map((row) => ({
              value: share(row, part.key),
              // Faded when the month has few answers
              itemStyle: { opacity: row.small_sample ? 0.4 : 1 },
            })),
            itemStyle: { color: part.colour(c), borderRadius: index === PARTS.length - 1 ? [4, 4, 0, 0] : 0 },
          })),
          {
            name: 'NPS',
            type: 'line',
            yAxisIndex: 1,
            z: 5,
            data: months.map((row) => ({
              value: row.nps,
              symbol: row.to_date ? 'emptyCircle' : 'circle',
              symbolSize: row.to_date ? 8 : 6,
            })),
            label: {
              show: true,
              position: 'top',
              color: c.heading,
              fontSize: 10,
              fontWeight: 600,
              backgroundColor: c.tooltipBg,
              borderRadius: 4,
              padding: [1, 4],
            },
            lineStyle: { color: c.heading, width: 2 },
            itemStyle: { color: c.heading },
          },
        ],
      }
    },
    [months],
  )

  return (
    <div>
      <ChartLegend
        items={[
          { key: 'nps', label: 'NPS (right axis)', swatch: 'h-0.5 w-5 rounded-full bg-[var(--eb-heading)]' },
          ...PARTS.map((p) => ({ key: p.key, label: p.label, colour: p.css })),
          { key: 'small', label: 'Faded = under 20 answers', colour: 'var(--eb-chart-1)', faded: true },
        ]}
      />
      <EChart buildOption={buildOption} height={260} ariaLabel="NPS and answer mix per month" />
      <ul className="sr-only">
        {months.map((row) => (
          <li key={row.month}>
            {formatMonth(row.month)}
            {row.to_date ? ' (to date)' : ''}: NPS {formatScore(row.nps)} from {row.responses} answers; {row.promoters}{' '}
            promoters, {row.passives} passives, {row.detractors} detractors
            {row.small_sample ? ' (small sample)' : ''}
          </li>
        ))}
      </ul>
    </div>
  )
}
