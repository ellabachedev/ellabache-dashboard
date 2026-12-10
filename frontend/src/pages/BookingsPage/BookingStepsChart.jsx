import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatPercent } from '../../utils/format.js'

// Booking steps as stacked columns, grouped like Looker's "Booking events" chart: blue = in the
// Shortcuts booking widget, orange = from a Book now / salon button on the website (first two steps
// only); the light-red cap = people who reached the step before but dropped out here. On top: the count and
// the drop (▼ 45%) in a red chip. Under each column: the step name (HTML). Counts and drops come
// from the API.
export default function BookingStepsChart({ steps }) {
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      // No outer gaps: the HTML step names below line up with the columns
      grid: { left: 0, right: 0, top: 56, bottom: 1 },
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
        formatter: (points) => tooltipHtml(steps, points[0].dataIndex),
      },
      series: [
        {
          name: 'Booking widget',
          type: 'bar',
          stack: 'step',
          barMaxWidth: 64,
          data: steps.map((s) => ({
            value: s.widget_count,
            // Round the top only when nothing is stacked above it
            itemStyle: { color: c.series[0], borderRadius: s.website_count || s.lost ? 0 : [8, 8, 0, 0] },
          })),
        },
        {
          name: 'Website buttons',
          type: 'bar',
          stack: 'step',
          barMaxWidth: 64,
          data: steps.map((s) => ({
            value: s.website_count,
            itemStyle: { color: c.series[1], borderRadius: s.lost ? 0 : [8, 8, 0, 0] },
          })),
        },
        {
          name: 'Dropped out here',
          type: 'bar',
          stack: 'step',
          barMaxWidth: 64,
          data: steps.map((s) => s.lost ?? 0),
          // See-through colour (not opacity), so the labels on top stay full strength
          itemStyle: { color: `${c.negative}40`, borderRadius: [8, 8, 0, 0] },
          label: {
            show: true,
            position: 'top',
            distance: 8,
            formatter: (p) => {
              const step = steps[p.dataIndex]
              const drop = step.lost_share ? `{d|▼ ${formatPercent(step.lost_share, 0)}}` : '{s|no drop}'
              // The first step has nothing before it, so only its count
              return p.dataIndex === 0 ? `{n|${formatCount(step.count)}}` : `{n|${formatCount(step.count)}}\n${drop}`
            },
            rich: {
              n: { color: c.heading, fontSize: 13, fontWeight: 700, lineHeight: 20, padding: [0, 0, 2, 0] },
              d: {
                color: c.negative,
                backgroundColor: `${c.negative}1f`,
                borderRadius: 999,
                padding: [3, 7],
                fontSize: 11,
                fontWeight: 700,
              },
              s: { color: c.subtle, fontSize: 11, padding: [3, 0] },
            },
          },
        },
      ],
    }),
    [steps],
  )

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2 text-xs text-body" aria-hidden="true">
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-1)]" /> Booking widget
        </span>
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--eb-chart-2)]" /> Website buttons
        </span>
        <span className="glass glass-capsule inline-flex items-center gap-2 rounded-full px-2.5 py-1 font-medium">
          <span className="h-2.5 w-2.5 rounded-sm bg-[var(--eb-danger)] opacity-30" /> Dropped out here (▼ = % of the
          step before)
        </span>
      </div>
      <EChart buildOption={buildOption} height={250} ariaLabel="Online booking steps and where people drop out" />
      {/* Step names under their columns: one equal-width cell per column */}
      <ol
        className="mt-2.5 grid text-center"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((step) => {
          return (
            <li key={step.key} className="flex min-w-0 flex-col items-center px-0.5">
              <span className="text-[0.6875rem] font-medium leading-tight text-body sm:text-xs">{step.label}</span>
              <span className="sr-only">{stepText(step)}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function stepText(step) {
  const parts = step.website_count
    ? ` (${formatCount(step.widget_count)} in the booking widget, ${formatCount(step.website_count)} from website buttons)`
    : ''
  const base = `${formatCount(step.count)}${parts}, ${formatPercent(step.share_of_clicks, 0)} of all “Book now” clicks`
  return step.lost ? `${base}; ${formatCount(step.lost)} dropped out (${formatPercent(step.lost_share, 0)})` : base
}

// Count with its widget / website split, share of all Book now clicks and the drop (all from the API).
function tooltipHtml(steps, index) {
  const step = steps[index]
  const row = (name, value) =>
    `<div style="display:flex;justify-content:space-between;gap:16px"><span>${name}</span><b>${value}</b></div>`
  const split = step.website_count
    ? row('Booking widget', formatCount(step.widget_count)) + row('Website buttons', formatCount(step.website_count))
    : ''
  const dropped = step.lost
    ? `<div style="margin-top:4px">▼ ${formatCount(step.lost)} dropped out here (${formatPercent(step.lost_share, 0)} of “${steps[index - 1].label}”)</div>`
    : ''
  return `<div style="font-weight:600;margin-bottom:4px">${step.label}: ${formatCount(step.count)}</div>${split}
    <div style="opacity:.75;margin-top:2px">${formatPercent(step.share_of_clicks, 1)} of all “Book now” clicks</div>${dropped}`
}
