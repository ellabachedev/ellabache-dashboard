import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatMonth } from '../../utils/format.js'
import { formatShare } from './ecommerceConfig.js'
import { monthAxis, monthPointSize } from '../../utils/monthAxis.js'

// Share of online sales from returning (or new) customers per month: this year (solid) vs last year (dashed).
// A rising line = more of the sales come from loyal customers. The month in progress is hollow.
// months: API `months`; mode: a GIFT_MODES entry; share: a SHARE_TYPES entry; compact: a narrow panel (fewer month labels).
export default function ReturningShareChart({ months, mode, share, compact = false }) {
  const buildOption = useCallback(
    (c) => {
      const colour = c.series[share.colour]
      return {
        textStyle: { fontFamily: c.font },
        grid: { left: 4, right: 16, top: 16, bottom: 0, containLabel: true },
        xAxis: monthAxis(
          months.map((m) => m.month),
          c,
          { boundaryGap: false },
          compact ? 6 : 13,
        ),
        yAxis: {
          type: 'value',
          min: 0,
          max: 1,
          interval: 0.25,
          splitLine: { lineStyle: { color: c.grid } },
          axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => `${Math.round(v * 100)}%` },
        },
        tooltip: {
          trigger: 'axis',
          ...tooltipStyle(c),
          formatter: (points) => {
            const m = months[points[0].dataIndex]
            const lastYear = m[mode.lastYear]
            const row = (label, value, style) =>
              `<div style="display:flex;justify-content:space-between;gap:16px;${style}"><span>${label}</span><b>${formatShare(value)}</b></div>`
            return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(m.month)}${m.to_date ? ' (to date)' : ''}</div>
              ${row('This year', m[mode.value][share.field], '')}
              ${lastYear ? row(m.to_date ? 'Same days last year' : 'Last year', lastYear[share.field], 'opacity:.8') : ''}`
          },
        },
        series: [
          {
            name: 'Last year',
            type: 'line',
            smooth: 0.25,
            symbol: 'none',
            data: months.map((m) => m[mode.lastYear]?.[share.field] ?? null),
            lineStyle: { color: c.subtle, width: 1.5, type: 'dashed' },
            itemStyle: { color: c.subtle },
          },
          {
            name: 'This year',
            type: 'line',
            smooth: 0.25,
            data: months.map((m) => ({
              value: m[mode.value][share.field],
              symbol: m.to_date ? 'emptyCircle' : 'circle',
              symbolSize: m.to_date ? 8 : monthPointSize(months.length),
            })),
            lineStyle: { color: colour, width: 2.5 },
            itemStyle: { color: colour },
            areaStyle: {
              color: {
                type: 'linear',
                x: 0,
                y: 0,
                x2: 0,
                y2: 1,
                colorStops: [
                  { offset: 0, color: `${colour}33` },
                  { offset: 1, color: `${colour}00` },
                ],
              },
            },
          },
        ],
      }
    },
    [months, mode, share, compact],
  )

  return (
    <div>
      <EChart
        buildOption={buildOption}
        height={240}
        ariaLabel={`Share of online sales from ${share.value} customers per month`}
      />
      <ul className="sr-only">
        {months.map((m) => (
          <li key={m.month}>
            {formatMonth(m.month)}
            {m.to_date ? ' (to date)' : ''}: {formatShare(m[mode.value][share.field])}
          </li>
        ))}
      </ul>
    </div>
  )
}
