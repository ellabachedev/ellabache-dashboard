import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatMoney, formatMoneyAxis, formatMoneyShort } from '../../utils/format.js'

// Axis money without decimals: $80K, $1.5M (CLAUDE.md)
// Short name under a column: drops "Sample" / "Bonus" / "GWP" (the colour and legend show the
// type) and cuts long names; the tooltip shows the full name.
function shortName(title) {
  const name = title
    .replace(/\b(sample|bonus|gwp)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
  return name.length > 26 ? `${name.slice(0, 25)}…` : name
}

// Vertical column chart: one column per gift product, coloured by gift type (Bonus Mini = chart
// colour 1, GWP = chart colour 4, other = grey), the value on top of each column.
// products: [{ title, gift_type, units, sales }] in the order to show; measure: 'units' | 'sales'.
export default function GiftColumnsChart({ products, measure }) {
  const isMoney = measure === 'sales'
  // useCallback: the chart only redraws when the data changes (or the theme, inside EChart).
  const buildOption = useCallback(
    (c) => {
      const colour = (type) => (type === 'Bonus Mini' ? c.series[0] : type === 'GWP' ? c.series[3] : c.muted)
      return {
        textStyle: { fontFamily: c.font },
        grid: { left: 4, right: 4, top: 28, bottom: 0, containLabel: true },
        xAxis: {
          type: 'category',
          data: products.map((p) => shortName(p.title)),
          axisLine: { lineStyle: { color: c.grid } },
          axisTick: { show: false },
          // Every name shown, wrapped onto two lines under its column
          axisLabel: {
            color: c.label,
            fontSize: 11,
            interval: 0,
            width: 92,
            overflow: 'break',
            lineHeight: 14,
            margin: 10,
          },
        },
        yAxis: {
          type: 'value',
          min: 0, // columns always start at zero
          splitNumber: 4,
          splitLine: { lineStyle: { color: c.grid } },
          axisLabel: { color: c.subtle, fontSize: 11, formatter: isMoney ? formatMoneyAxis : (v) => formatCount(v) },
        },
        tooltip: {
          trigger: 'axis',
          axisPointer: { type: 'shadow', shadowStyle: { color: c.raised, opacity: 0.6 } },
          ...tooltipStyle(c),
          formatter: ([point]) => {
            const p = products[point.dataIndex]
            return `<div style="font-weight:600;margin-bottom:4px">${p.title}</div>
              <div style="color:${c.label}">${p.gift_type}</div>
              <div>Units given <b style="margin-left:8px">${formatCount(p.units)}</b></div>
              <div>Order sales <b style="margin-left:8px">${formatMoney(p.sales)}</b></div>`
          },
        },
        series: [
          {
            type: 'bar',
            barMaxWidth: 48,
            data: products.map((p) => ({
              value: p[measure],
              itemStyle: { color: colour(p.gift_type), borderRadius: [4, 4, 0, 0] },
            })),
            emphasis: { itemStyle: { opacity: 0.85 } },
            // The value on top of each column reads faster than the axis
            label: {
              show: true,
              position: 'top',
              distance: 6,
              color: c.heading,
              fontSize: 11,
              fontWeight: 600,
              formatter: ({ value }) => (isMoney ? formatMoneyShort(value) : formatCount(value)),
            },
          },
        ],
      }
    },
    [products, measure, isMoney],
  )

  return (
    <>
      <EChart
        buildOption={buildOption}
        height={300}
        ariaLabel={`Top gift products by ${isMoney ? 'order sales' : 'units given'}`}
      />
      {/* Same numbers as text for screen readers */}
      <ul className="sr-only">
        {products.map((p) => (
          <li key={p.sku}>
            {p.title} ({p.gift_type}): {formatCount(p.units)} units, {formatMoney(p.sales)} order sales
          </li>
        ))}
      </ul>
    </>
  )
}
