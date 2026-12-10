import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatMonth, formatPercent } from '../../utils/format.js'
import { monthAxis, monthPointSize } from '../../utils/monthAxis.js'

// Online booking conversion per month (Google Analytics):
// a soft area chart of the conversion rate (bookings ÷ booking-widget clicks, the score card's rate).
// The hover shows the counts behind each month's rate.
// months: API `months`.
export default function BookingConversionChart({ months }) {
  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 16, top: 28, bottom: 0, containLabel: true },
      xAxis: monthAxis(
        months.map((m) => m.month),
        c,
      ),
      yAxis: {
        type: 'value',
        min: 0,
        splitNumber: 3,
        splitLine: { lineStyle: { color: c.grid, type: 'dashed' } },
        axisLabel: { color: c.subtle, fontSize: 11, formatter: (v) => `${Math.round(v * 100)}%` },
      },
      tooltip: {
        trigger: 'axis',
        ...tooltipStyle(c),
        formatter: (points) => tooltipHtml(months[points[0].dataIndex]),
      },
      series: [
        {
          name: 'Booking conversion rate',
          type: 'line',
          smooth: 0.35,
          data: months.map((m) => ({
            value: m.booking_rate,
            // The month in progress is a hollow point
            symbol: m.to_date ? 'emptyCircle' : 'circle',
            symbolSize: m.to_date ? 9 : monthPointSize(months.length) + 4,
          })),
          lineStyle: { color: c.series[0], width: 3 },
          itemStyle: { color: c.series[0], borderColor: c.tooltipBg, borderWidth: 2 },
          // Soft fill under the line, fading to nothing at the bottom
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: `${c.series[0]}55` },
                { offset: 1, color: `${c.series[0]}00` },
              ],
            },
          },
          label: {
            show: true,
            position: 'top',
            distance: 8,
            color: c.heading,
            fontSize: 12,
            fontWeight: 700,
            formatter: (p) => formatPercent(p.value, 1),
          },
        },
      ],
    }),
    [months],
  )

  return (
    <div>
      <EChart buildOption={buildOption} height={230} ariaLabel="Booking conversion rate per month" />
      <ul className="sr-only">
        {months.map((m) => (
          <li key={m.month}>
            {formatMonth(m.month)}
            {m.to_date ? ' (to date)' : ''}: conversion {formatPercent(m.booking_rate, 1)},{' '}
            {formatCount(m.widget_clicks)} booking widget clicks, {formatCount(m.bookings)} bookings
          </li>
        ))}
      </ul>
    </div>
  )
}

// Hover card: the rate and the counts behind it.
function tooltipHtml(m) {
  const row = (label, value, style = '') =>
    `<div style="display:flex;justify-content:space-between;gap:16px;${style}"><span>${label}</span><b>${value}</b></div>`
  return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(m.month)}${m.to_date ? ' (to date)' : ''}</div>
    ${row('Conversion rate', formatPercent(m.booking_rate, 1))}
    ${row('Booking widget clicks', formatCount(m.widget_clicks))}
    ${row('Bookings', formatCount(m.bookings))}`
}
