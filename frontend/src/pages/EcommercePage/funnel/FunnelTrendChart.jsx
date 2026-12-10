import { useCallback } from 'react'
import EChart from '../../../components/EChart.jsx'
import { tooltipStyle } from '../../../theme/chartColors.js'
import { formatCount, formatMonth, formatPercent } from '../../../utils/format.js'
import { monthAxis, monthPointSize } from '../../../utils/monthAxis.js'

// One funnel step rate per month (area line), e.g. "Went to checkout" = checkouts ÷ carts.
// The month in progress is a hollow point. With all countries, "Added to cart" shades Jul–Sep 2026:
// extra bot visits from Singapore make that rate dip (API note; Australia only has no such dip).
// months: API `months`; step: a TREND_STEPS entry; showBots: shade the bot months.
const BOT_MONTHS = ['2026-07-01', '2026-09-01']

export default function FunnelTrendChart({ months, step, showBots }) {
  const buildOption = useCallback(
    (c) => {
      const colour = c.series[step.colour]
      const isoMonths = months.map((m) => m.month)
      // Category axis: the shaded range is given by position in the month list
      const [from, to] = BOT_MONTHS.map((m) => isoMonths.indexOf(m))
      const shade = showBots && step.value === 'cart' && from >= 0 && to >= 0
      return {
        textStyle: { fontFamily: c.font },
        // Room at the top and right for the point labels
        grid: { left: 4, right: 20, top: 28, bottom: 0, containLabel: true },
        xAxis: monthAxis(isoMonths, c, { boundaryGap: false }, 7),
        yAxis: {
          type: 'value',
          min: 0,
          splitNumber: 4,
          splitLine: { lineStyle: { color: c.grid } },
          axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => `${Math.round(v * 100)}%` },
        },
        tooltip: {
          trigger: 'axis',
          ...tooltipStyle(c),
          formatter: (points) => {
            const m = months[points[0].dataIndex]
            const r = m.rates
            return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(m.month)}${m.to_date ? ' (to date)' : ''}</div>
              <div style="display:flex;justify-content:space-between;gap:16px"><span>${step.label}</span><b>${formatPercent(r[step.field], 1)}</b></div>
              <div style="opacity:.75;font-size:11px;margin-top:4px">${formatCount(r.visits)} visits → ${formatCount(r.carts)} carts → ${formatCount(r.checkouts)} checkouts → ${formatCount(r.purchases)} bought</div>`
          },
        },
        series: [
          {
            name: step.label,
            type: 'line',
            smooth: 0.25,
            data: months.map((m, i) => ({
              value: m.rates[step.field],
              // The first label grows rightwards, so it doesn't sit on the axis numbers
              label: i === 0 ? { align: 'left', offset: [-2, 0] } : undefined,
              symbol: m.to_date ? 'emptyCircle' : 'circle',
              symbolSize: m.to_date ? 8 : monthPointSize(months.length) + 1,
            })),
            lineStyle: { color: colour, width: 2.5 },
            itemStyle: { color: colour },
            // The rate written above each point, so it can be read without hovering
            label: {
              show: true,
              position: 'top',
              distance: 6,
              color: c.heading,
              fontSize: 11,
              fontWeight: 600,
              formatter: (p) => formatPercent(p.value, 1),
            },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: `${colour}40` },
                  { offset: 1, color: `${colour}00` },
                ],
              },
            },
            markArea: shade
              ? {
                  silent: true,
                  itemStyle: { color: `${c.muted}33` },
                  label: { color: c.subtle, fontSize: 10, position: 'insideTop' },
                  data: [[{ name: 'Bot visits', xAxis: from }, { xAxis: to }]],
                }
              : undefined,
          },
        ],
      }
    },
    [months, step, showBots],
  )

  return (
    <div>
      <EChart buildOption={buildOption} height={230} ariaLabel={`${step.label} per month, ${step.of}`} />
      <ul className="sr-only">
        {months.map((m) => (
          <li key={m.month}>
            {formatMonth(m.month)}
            {m.to_date ? ' (to date)' : ''}: {formatPercent(m.rates[step.field], 1)} {step.of}
          </li>
        ))}
      </ul>
    </div>
  )
}
