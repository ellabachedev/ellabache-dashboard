// Month axis for ECharts charts with one point or bar per month ("2026-02-01", …).
// Labels say "Feb", with the full year underneath on the first label and on every January
// ("Jan / 2026"), so a label is never mistaken for a date like 26 February.
// Long ranges or narrow charts show fewer labels (every 2nd, 3rd, 6th or 12th month), always
// including January, and any label that would still overlap is hidden.

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// Steps that divide 12, so January is always one of the labelled months
const STEPS = [1, 2, 3, 6, 12]

// How many months apart the labels are, so there are at most `maxLabels` of them.
export function monthLabelStep(count, maxLabels = 13) {
  return STEPS.find((step) => Math.ceil(count / step) <= maxLabels) ?? 12
}

// Smaller dots when there are many months, so a long line stays clean.
export function monthPointSize(count) {
  return count > 24 ? 3 : 5
}

const monthNumber = (iso) => Number(iso.slice(5, 7))

// The category x-axis. isoMonths: first day of each month (ISO text); c: chart colours.
// options: extra axis settings, e.g. { boundaryGap: false } for line charts;
// maxLabels: fewer for narrow charts (default 13).
export function monthAxis(isoMonths, c, options = {}, maxLabels = 13) {
  const step = monthLabelStep(isoMonths.length, maxLabels)
  // Labelled months: January and every `step` months after it (so labels never sit side by side)
  const isLabelled = (index) => (monthNumber(isoMonths[index]) - 1) % step === 0
  const firstLabelled = isoMonths.findIndex((_, index) => isLabelled(index))
  return {
    type: 'category',
    data: isoMonths,
    axisLine: { lineStyle: { color: c.grid } },
    axisTick: { show: false },
    axisLabel: {
      margin: 10,
      interval: (index) => isLabelled(index),
      hideOverlap: true,
      formatter: (iso, index) => {
        const name = `{m|${MONTH_NAMES[monthNumber(iso) - 1]}}`
        // Year under the first label and under every January
        return index === firstLabelled || monthNumber(iso) === 1 ? `${name}\n{y|${iso.slice(0, 4)}}` : name
      },
      rich: {
        m: { color: c.subtle, fontSize: 11, lineHeight: 14 },
        y: { color: c.label, fontSize: 10, fontWeight: 600, lineHeight: 14 },
      },
    },
    ...options,
  }
}
