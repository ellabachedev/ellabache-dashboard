import { useCallback } from 'react'
import EChart from '../../components/EChart.jsx'
import { tooltipStyle } from '../../theme/chartColors.js'
import { formatCount, formatPercent } from '../../utils/format.js'

// A donut of channels (top few + "Others"), with the total in the middle and a legend beside it.
// slices: [{ label, value, share, slot, grey }] from BookingChannels; slot = colour number (same channel,
// same colour in both donuts); grey = 'unknown' (darker) or 'others' (lighter).
// A "donut" is a pie chart with a hole; the hole holds the total.
export default function ChannelDonut({ slices, total, totalLabel, ariaLabel }) {
  const buildOption = useCallback(
    (c) => {
      const colourOf = (s) => (s.grey === 'unknown' ? c.subtle : s.grey ? c.muted : c.series[s.slot % c.series.length])
      const coloured = slices.map((s) => ({ ...s, colour: colourOf(s) }))
      return {
        textStyle: { fontFamily: c.font },
        tooltip: {
          trigger: 'item',
          ...tooltipStyle(c),
          formatter: (p) =>
            `<div style="font-weight:600">${p.name}</div>${formatCount(p.value)} · ${formatPercent(p.data.share, 1)}`,
        },
        series: [
          {
            type: 'pie',
            radius: ['62%', '88%'],
            padAngle: 2,
            itemStyle: { borderRadius: 6 },
            label: { show: false },
            emphasis: { scale: true, scaleSize: 4 },
            data: coloured.map((s) => ({
              name: s.label,
              value: s.value,
              share: s.share,
              itemStyle: { color: s.colour },
            })),
          },
        ],
      }
    },
    [slices],
  )

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative h-48 w-48 shrink-0">
        <EChart buildOption={buildOption} height={192} ariaLabel={ariaLabel} />
        {/* Total in the hole of the donut */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-2xl font-extrabold tracking-tight text-heading">{formatCount(total)}</span>
          <span className="text-xs text-subtle">{totalLabel}</span>
        </div>
      </div>
      <Legend slices={slices} />
    </div>
  )
}

// Legend rows: colour dot, channel, value and share (dot colours match the slices).
function Legend({ slices }) {
  return (
    <ul className="w-full min-w-0 flex-1 space-y-2 text-[13px]">
      {slices.map((s) => {
        const colour =
          s.grey === 'unknown'
            ? 'var(--eb-subtle)'
            : s.grey
              ? 'var(--eb-chart-muted)'
              : `var(--eb-chart-${(s.slot % 6) + 1})`
        return (
          <li key={s.label} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colour }} />
            <span className="min-w-0 flex-1 truncate text-body">{s.label}</span>
            <span className="font-semibold tabular-nums text-heading">{formatCount(s.value)}</span>
            <span className="w-11 text-right tabular-nums text-subtle">{formatPercent(s.share, 0)}</span>
          </li>
        )
      })}
    </ul>
  )
}
