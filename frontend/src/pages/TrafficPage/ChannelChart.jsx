import { useCallback, useMemo } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatChange, formatCount, formatMoney, formatMoneyWhole, formatPercent } from '../../utils/format.js'
import { isUnknownChannel } from '../EcommercePage/ecommerceConfig.js'

// Horizontal bars, one row per channel, biggest at the top. For sessions a light-blue bar under each
// shows the same dates last year. Untracked visits are grey and listed last (ChannelsPanel). The tooltip shows every number.
export default function ChannelChart({ rows, measure }) {
  // ECharts draws the first category at the bottom, so reverse to put the biggest on top
  const ordered = useMemo(() => [...rows].reverse(), [rows])

  const buildOption = useCallback(
    (c) => {
      const current = {
        name: 'These dates',
        type: 'bar',
        barMaxWidth: 11,
        barGap: '25%',
        data: ordered.map((row) => ({
          value: row[measure.value],
          itemStyle: {
            color: isUnknownChannel(row.channel) ? c.muted : c.series[0],
          },
        })),
        itemStyle: { borderRadius: [0, 4, 4, 0] },
        label: {
          show: true,
          position: 'right',
          color: c.label,
          fontSize: 11,
          formatter: (p) => measure.format(p.value),
        },
      }
      const lastYear = {
        name: 'Same days last year',
        type: 'bar',
        barMaxWidth: 11,
        data: ordered.map((row) => ({
          value: row.sessions_last_year,
          itemStyle: { color: isUnknownChannel(row.channel) ? c.muted : c.series[0] },
        })),
        itemStyle: {
          opacity: 0.3,
          borderRadius: [0, 4, 4, 0],
        },
      }
      return {
        textStyle: { fontFamily: c.font },
        grid: { left: 4, right: 56, top: 4, bottom: 0, containLabel: true },
        xAxis: {
          type: 'value',
          min: 0,
          splitNumber: 4,
          splitLine: { lineStyle: { color: c.grid } },
          // hideOverlap: on phones skip axis numbers that would run into each other
          axisLabel: {
            color: c.subtle,
            fontSize: 11,
            hideOverlap: true,
            formatter: measure.axis,
          },
        },
        yAxis: {
          type: 'category',
          data: ordered.map((row) => row.channel),
          axisLine: { lineStyle: { color: c.grid } },
          axisTick: { show: false },
          axisLabel: { color: c.label, fontSize: 12 },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow' },
          ...tooltipStyle(c),
          formatter: (points) => tooltipHtml(ordered[points[0].dataIndex]),
        },
        // Last year first, so it sits below this year's bar in each row
        series: measure.value === 'sessions' ? [lastYear, current] : [current],
      }
    },
    [ordered, measure],
  )

  return (
    <div>
      <EChart
        buildOption={buildOption}
        height={rows.length * (measure.value === 'sessions' ? 30 : 24) + 30}
        ariaLabel={`${measure.label} by channel`}
      />
      <ul className="sr-only">
        {rows.map((row) => (
          <li key={row.channel}>{tooltipText(row)}</li>
        ))}
      </ul>
    </div>
  )
}

// Every number for one channel, as in the old table.
function tooltipLines(row) {
  return [
    ['Sessions', formatCount(row.sessions)],
    ['Last year', `${formatCount(row.sessions_last_year)} (${formatChange(row.sessions_change)})`],
    ['Share of sessions', formatPercent(row.share, 1)],
    ['Orders', formatCount(row.orders)],
    ['Revenue', formatMoneyWhole(row.revenue)],
    ['Bookings', formatCount(row.bookings)],
    ['Conversion rate', formatPercent(row.conversion_rate, 2)],
    ['Value per visit', formatMoney(row.revenue_per_session)],
    ['Share of sales', formatPercent(row.revenue_share, 1)],
  ]
}

function tooltipHtml(row) {
  const lines = tooltipLines(row)
    .map(
      ([name, value]) =>
        `<div style="display:flex;justify-content:space-between;gap:16px"><span>${name}</span><b>${value}</b></div>`,
    )
    .join('')
  return `<div style="font-weight:600;margin-bottom:4px">${row.channel}</div>${lines}`
}

function tooltipText(row) {
  return `${row.channel}: ${tooltipLines(row)
    .map(([name, value]) => `${name} ${value}`)
    .join(', ')}`
}
