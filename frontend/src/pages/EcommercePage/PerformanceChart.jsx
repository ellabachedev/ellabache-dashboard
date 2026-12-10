import { useCallback, useMemo } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { YEAR_STYLES } from './ecommerceConfig.js'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// One metric (e.g. total sales) per month, January to December, one line per year.
// years: API `years` (oldest first); metric: { key, label, format, axis }.
export default function PerformanceChart({ years, metric }) {
  const newestFirst = useMemo(() => [...years].reverse(), [years])

  const buildOption = useCallback(
    (c) => {
      const valueOf = (line, m) => line.months.find((x) => x.month === m)
      return {
        textStyle: { fontFamily: c.font },
        grid: { left: 4, right: 16, top: 24, bottom: 0, containLabel: true },
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: MONTHS,
          axisLine: { lineStyle: { color: c.grid } },
          axisTick: { show: false },
          axisLabel: { color: c.subtle, fontSize: 11 },
        },
        yAxis: {
          type: 'value',
          min: 0,
          splitNumber: 4,
          splitLine: { lineStyle: { color: c.grid } },
          axisLabel: { color: c.subtle, fontSize: 11, formatter: metric.axis },
        },
        tooltip: {
          trigger: 'axis',
          ...tooltipStyle(c),
          formatter: (points) => {
            const m = points[0].dataIndex + 1
            const lines = newestFirst
              .map((line, i) => {
                const point = valueOf(line, m)
                if (!point || point[metric.key] === null) return ''
                const mark = `<span style="display:inline-block;width:10px;border-top:2px ${YEAR_STYLES[i].type} ${YEAR_STYLES[i].colour(c)};margin-right:6px;vertical-align:middle"></span>`
                const note = point.to_date ? ' <span style="opacity:.7">(to date)</span>' : ''
                return `<div style="display:flex;justify-content:space-between;gap:16px"><span>${mark}${line.year}${note}</span><b>${metric.format(point[metric.key])}</b></div>`
              })
              .join('')
            return `<div style="font-weight:600;margin-bottom:4px">${MONTHS[m - 1]}</div>${lines}`
          },
        },
        // Draw the oldest year first so this year sits on top
        series: newestFirst
          .map((line, i) => {
            const style = YEAR_STYLES[i]
            const colour = style.colour(c)
            const last = line.months[line.months.length - 1]
            return {
              name: String(line.year),
              type: 'line',
              smooth: 0.25,
              z: 10 - i,
              data: MONTHS.map((_, index) => {
                const point = valueOf(line, index + 1)
                if (!point) return null
                const isLast = i === 0 && point === last
                return {
                  value: point[metric.key],
                  // The month in progress is a hollow point: it is not a full month yet
                  symbol: point.to_date ? 'emptyCircle' : 'circle',
                  symbolSize: point.to_date ? 8 : i === 0 ? 5 : 3,
                  // Label only this year's latest month, so the chart stays readable
                  label: isLast
                    ? {
                        show: true,
                        position: 'top',
                        // Near the right edge the label grows leftwards, so it never gets cut off on phones
                        align: index >= 9 ? 'right' : 'center',
                        offset: index >= 9 ? [8, 0] : [0, 0],
                        formatter: (p) => metric.format(p.value),
                        color: c.heading,
                        fontWeight: 700,
                        fontSize: 11,
                        backgroundColor: c.tooltipBg,
                        borderColor: c.grid,
                        borderWidth: 1,
                        borderRadius: 6,
                        padding: [3, 6],
                      }
                    : undefined,
                }
              }),
              lineStyle: { color: colour, width: style.width, type: style.type },
              itemStyle: { color: colour },
              // Soft fill under this year's line only
              areaStyle:
                i === 0
                  ? {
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
                    }
                  : undefined,
            }
          })
          .reverse(),
      }
    },
    [newestFirst, metric],
  )

  return (
    <div>
      <EChart
        buildOption={buildOption}
        height={220}
        ariaLabel={`${metric.label} per month, ${years.map((y) => y.year).join(', ')}`}
      />
      <ul className="sr-only">
        {newestFirst.map((line) => (
          <li key={line.year}>
            {line.year}:{' '}
            {line.months
              .map((p) => `${MONTHS[p.month - 1]}${p.to_date ? ' (to date)' : ''} ${metric.format(p[metric.key])}`)
              .join(', ')}
          </li>
        ))}
      </ul>
    </div>
  )
}
