// Sorts table rows in the browser, for small tables whose rows all arrive in one answer
// (display only: every number comes from the API).
// sort: { by: column key, dir: 'asc' | 'desc' }. Empty values always go last; rows for which
// pinLast(row) is true (e.g. "No salon recorded") stay at the very end.
export function sortRows(rows, { by, dir }, pinLast = () => false) {
  const sign = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    if (pinLast(a) !== pinLast(b)) return pinLast(a) ? 1 : -1
    const x = a[by]
    const y = b[by]
    if (x === null || x === undefined) return 1
    if (y === null || y === undefined) return -1
    return typeof x === 'string' ? sign * x.localeCompare(y) : sign * (x - y)
  })
}
