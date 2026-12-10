import { useCallback, useMemo } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatPercent } from '../../utils/format.js'

// Book now clicks per button, most used first (horizontal bars). Shows which places on the website
// people really book from, so little-used buttons stand out. Clicks and shares come from the API.
export default function BookNowButtonsChart({ buttons }) {
  // ECharts draws the first category at the bottom, so reverse to put the most used on top
  const ordered = useMemo(() => [...buttons].reverse(), [buttons])

  const buildOption = useCallback(
    (c) => ({
      textStyle: { fontFamily: c.font },
      grid: { left: 4, right: 84, top: 0, bottom: 0, containLabel: true },
      xAxis: { type: 'value', min: 0, show: false },
      yAxis: {
        type: 'category',
        data: ordered.map((b) => b.label),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: c.label, fontSize: 12 },
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        ...tooltipStyle(c),
        formatter: (points) => {
          const b = ordered[points[0].dataIndex]
          return `<div style="font-weight:600;margin-bottom:4px">${b.label}</div>${formatCount(b.clicks)} clicks · ${formatPercent(b.share, 1)} of all Book now clicks`
        },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 12,
          data: ordered.map((b) => b.clicks),
          itemStyle: { color: c.series[0], borderRadius: 6 },
          label: {
            show: true,
            position: 'right',
            distance: 8,
            formatter: (p) => `{n|${formatCount(p.value)}} {s|${formatPercent(ordered[p.dataIndex].share, 0)}}`,
            rich: {
              n: { color: c.heading, fontSize: 12, fontWeight: 700 },
              s: { color: c.subtle, fontSize: 11 },
            },
          },
        },
      ],
    }),
    [ordered],
  )

  return (
    <div>
      <EChart
        buildOption={buildOption}
        height={buttons.length * 32}
        ariaLabel="Book now clicks per button on the website"
      />
      <ul className="sr-only">
        {buttons.map((b) => (
          <li key={b.key}>
            {b.label}: {formatCount(b.clicks)} clicks ({formatPercent(b.share, 1)})
          </li>
        ))}
      </ul>
    </div>
  )
}
