import { useCallback } from 'react'
import ChangeChip from '../../../components/ChangeChip.jsx'
import ChartLegend from '../../../components/ChartLegend.jsx'
import EChart from '../../../components/EChart.jsx'
import InfoLabel from '../../../components/InfoLabel.jsx'
import { tooltipStyle } from '../../../theme/chartColors.js'
import { formatCount, formatPercent } from '../../../utils/format.js'
import { FUNNEL_VERBS, funnelPoints } from '../ecommerceConfig.js'
import { FUNNEL_HELP } from '../metricHelp.js'

// The visit-to-purchase funnel as columns: one column per step (visits that reached it, to scale;
// "Bought" in green), with a faded red cap on top = the people who reached the step before but left
// here, so each column stands as tall as the step before. Above: the count and the drop (▼ 92%).
// Under each column (HTML): the step name, its share of all visits and the change vs last year.
// steps: API `steps` (all numbers come from the API), already cut to the view (e.g. from the cart on).
const LEGEND = [
  { key: 'step', label: 'Reached the step', colour: 'var(--eb-chart-1)' },
  { key: 'bought', label: 'Bought', colour: 'var(--eb-chart-3)' },
  { key: 'left', label: 'Left at this step', colour: 'var(--eb-danger)', faded: true },
]

export default function FunnelBarChart({ steps }) {
  const buildOption = useCallback(
    (c) => {
      const colourOf = (i) => (i === steps.length - 1 ? c.series[2] : c.series[0])
      return {
        textStyle: { fontFamily: c.font },
        // No outer gaps: the HTML step names below line up with the columns
        grid: { left: 0, right: 0, top: 58, bottom: 1 },
        xAxis: {
          type: 'category',
          data: steps.map((s) => s.label),
          axisLine: { lineStyle: { color: c.grid } },
          axisTick: { show: false },
          axisLabel: { show: false },
        },
        yAxis: { type: 'value', min: 0, show: false },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          ...tooltipStyle(c),
          formatter: (points) => tooltipHtml(steps[points[0].dataIndex]),
        },
        series: [
          {
            name: 'Reached this step',
            type: 'bar',
            stack: 'step',
            barMaxWidth: 88,
            data: steps.map((s, i) => ({
              value: s.sessions.value,
              itemStyle: {
                color: {
                  type: 'linear',
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: colourOf(i) },
                    { offset: 1, color: `${colourOf(i)}b3` },
                  ],
                },
                borderRadius: s.lost && i > 0 ? 0 : [10, 10, 0, 0],
              },
            })),
          },
          {
            name: 'Left at this step',
            type: 'bar',
            stack: 'step',
            barMaxWidth: 88,
            // The first column shown has nothing before it on the chart, so no cap
            data: steps.map((s, i) => (i === 0 ? 0 : (s.lost ?? 0))),
            // See-through colour (not opacity), so the labels on top stay full strength
            itemStyle: { color: `${c.negative}33`, borderRadius: [10, 10, 0, 0] },
            label: {
              show: true,
              position: 'top',
              distance: 8,
              formatter: (p) => {
                const s = steps[p.dataIndex]
                const count = `{n|${formatCount(s.sessions.value)}}`
                return p.dataIndex === 0 || s.lost_share == null
                  ? count
                  : `${count}\n{d|▼ ${formatPercent(s.lost_share, 0)} left}`
              },
              rich: {
                n: { color: c.heading, fontSize: 15, fontWeight: 700, lineHeight: 22, padding: [0, 0, 2, 0] },
                d: {
                  color: c.negative,
                  backgroundColor: `${c.negative}1f`,
                  borderRadius: 999,
                  padding: [3, 8],
                  fontSize: 11,
                  fontWeight: 700,
                },
              },
            },
          },
        ],
      }
    },
    [steps],
  )

  return (
    <div>
      <ChartLegend items={LEGEND} />
      <EChart buildOption={buildOption} height={260} ariaLabel="Online store funnel: visits, cart, checkout, bought" />
      {/* Step names under their columns: one equal-width cell per column */}
      <ol className="mt-3 grid text-center" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((step) => (
          <li key={step.key} className="flex min-w-0 flex-col items-center gap-0.5 px-1">
            <span className="text-xs font-semibold text-heading sm:text-[0.8125rem]">
              <InfoLabel label={step.label} help={FUNNEL_HELP[step.key]} />
            </span>
            <span className="text-[0.6875rem] text-subtle sm:text-xs">
              {step.key === 'visits' ? 'all visits' : `${formatPercent(step.of_visits.value, 2)} of visits`}
            </span>
            <span className="hidden sm:block">
              {step.key === 'visits' ? (
                <ChangeChip change={step.sessions.change} compact />
              ) : (
                <ChangeChip change={step.of_visits.change} formatRate={funnelPoints} compact />
              )}
            </span>
            <span className="sr-only">{stepText(step)}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function stepText(step) {
  if (step.of_previous == null) return `${formatCount(step.sessions.value)} visits`
  return `${formatCount(step.sessions.value)}; ${formatPercent(step.of_previous.value, 1)} ${FUNNEL_VERBS[step.key]}, ${formatCount(step.lost)} left`
}

function tooltipHtml(step) {
  const row = (label, value, style = '') =>
    `<div style="display:flex;justify-content:space-between;gap:16px;${style}"><span>${label}</span><b>${value}</b></div>`
  const lines = [row('Visits at this step', formatCount(step.sessions.value))]
  if (step.of_previous) {
    lines.push(row(`Went on (${FUNNEL_VERBS[step.key]})`, formatPercent(step.of_previous.value, 1)))
    lines.push(
      row(
        'Left here',
        `${formatCount(step.lost)} (${formatPercent(step.lost_share, 1)})`,
        'color:var(--eb-danger-ink)',
      ),
    )
  }
  lines.push(row('Share of all visits', formatPercent(step.of_visits.value, 2), 'opacity:.8'))
  return `<div style="font-weight:600;margin-bottom:4px">${step.label}</div>${lines.join('')}`
}
