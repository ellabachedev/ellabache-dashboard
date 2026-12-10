import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatMoney, formatMoneyAxis, formatMonth } from '../../utils/format.js'
import { CUSTOMER_TYPES } from './ecommerceConfig.js'
import { monthAxis } from '../../utils/monthAxis.js'

// Online sales per month, stacked: returning customers at the bottom, new customers on top,
// with last year's total as a dashed line. The month in progress is see-through.
// months: API `months`; mode: a GIFT_MODES entry (all orders, or without gift cards).
export default function CustomerSalesChart({ months, mode }) {
  const buildOption = useCallback(
    (c) => {
      const mixOf = (m) => m[mode.value]
      const lastYearOf = (m) => m[mode.lastYear]
      return {
        textStyle: { fontFamily: c.font },
        grid: { left: 4, right: 8, top: 16, bottom: 0, containLabel: true },
        xAxis: monthAxis(
          months.map((m) => m.month),
          c,
        ),
        yAxis: {
          type: 'value',
          min: 0,
          splitNumber: 4,
          splitLine: { lineStyle: { color: c.grid } },
          axisLabel: { color: c.subtle, fontSize: 11, formatter: formatMoneyAxis },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow', shadowStyle: { color: `${c.raised}99` } },
          ...tooltipStyle(c),
          formatter: (points) => {
            const m = months[points[0].dataIndex]
            const mix = mixOf(m)
            const lastYear = lastYearOf(m)
            const rows = CUSTOMER_TYPES.map((type) => {
              const dot = `<span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${c.series[type.colour]};margin-right:6px"></span>`
              return `<div style="display:flex;justify-content:space-between;gap:16px"><span>${dot}${type.label}</span><b>${formatMoney(mix[`${type.key}_sales`])}</b></div>
                <div style="opacity:.7;margin:0 0 4px 14px">${formatCount(mix[`${type.key}_customers`])} customers · ${formatCount(mix[`${type.key}_orders`])} orders</div>`
            }).join('')
            const lastYearText = lastYear
              ? `<div style="display:flex;justify-content:space-between;gap:16px;opacity:.8"><span>${m.to_date ? 'Same days last year' : 'Last year'}</span><b>${formatMoney(lastYear.total_sales)}</b></div>`
              : ''
            return `<div style="font-weight:600;margin-bottom:4px">${formatMonth(m.month)}${m.to_date ? ' (to date)' : ''}</div>${rows}
              <div style="display:flex;justify-content:space-between;gap:16px;border-top:1px solid ${c.grid};padding-top:4px"><span>Total</span><b>${formatMoney(mix.total_sales)}</b></div>${lastYearText}`
          },
        },
        series: [
          ...CUSTOMER_TYPES.map((type, i) => {
            // Round only the top of the stack
            const radius = i === CUSTOMER_TYPES.length - 1 ? [4, 4, 0, 0] : 0
            const colour = c.series[type.colour]
            return {
              name: type.label,
              type: 'bar',
              stack: 'sales',
              barMaxWidth: 24,
              data: months.map((m) => ({
                value: mixOf(m)[`${type.key}_sales`],
                itemStyle: m.to_date ? { color: `${colour}66`, borderRadius: radius } : undefined,
              })),
              itemStyle: { color: colour, borderRadius: radius },
            }
          }),
          {
            name: 'Last year',
            type: 'line',
            smooth: 0.25,
            symbol: 'circle',
            symbolSize: 4,
            data: months.map((m) => lastYearOf(m)?.total_sales ?? null),
            lineStyle: { color: c.subtle, width: 1.5, type: 'dashed' },
            itemStyle: { color: c.subtle },
            z: 5,
          },
        ],
      }
    },
    [months, mode],
  )

  return (
    <div>
      <EChart
        buildOption={buildOption}
        height={240}
        ariaLabel="Online sales per month from new and returning customers"
      />
      <ul className="sr-only">
        {months.map((m) => (
          <li key={m.month}>
            {formatMonth(m.month)}
            {m.to_date ? ' (to date)' : ''}: returning {formatMoney(m[mode.value].returning_sales)}, new{' '}
            {formatMoney(m[mode.value].new_sales)}
          </li>
        ))}
      </ul>
    </div>
  )
}
