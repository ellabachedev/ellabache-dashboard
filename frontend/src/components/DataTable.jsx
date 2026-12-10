import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import Button from './Button.jsx'

const maxOf = (rows, key) => Math.max(...rows.map((row) => row[key] ?? 0), 0)

// Number with a slim bar beside it, scaled to the largest value on this page (display only).
// muted: a grey bar (rows that are not a real item, e.g. "No salon recorded").
function BarCell({ value, max, text, muted = false }) {
  const width = max > 0 ? Math.max(2, (value / max) * 100) : 0
  return (
    <span className="flex items-center justify-end gap-3">
      <span aria-hidden="true" className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-raised lg:block">
        <span
          className={`bar-grow block h-full rounded-full ${muted ? 'bg-chart-muted' : 'bg-accent-gradient'}`}
          style={{ width: `${width}%` }}
        />
      </span>
      <span>{text}</span>
    </span>
  )
}

// Rank number: the top three in bold, the rest in grey.
function Rank({ n }) {
  return (
    <span
      className={`tabular inline-flex min-w-6 justify-center text-xs ${n <= 3 ? 'font-bold text-heading' : 'text-subtle'}`}
    >
      {n}
    </span>
  )
}

// Column header; when `sort` is given and the column is sortable, it becomes a button that
// toggles the sort (numbers start high-to-low, names A–Z).
function HeaderCell({ col, sort }) {
  const align = col.numeric ? 'text-right' : ''
  const base = `px-4 py-2.5 font-semibold xl:px-5 ${align}`
  if (!sort || !col.sortable) {
    return (
      <th scope="col" className={base}>
        {col.label}
      </th>
    )
  }
  const active = sort.by === col.key
  const Arrow = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown
  const nextDir = active ? (sort.dir === 'asc' ? 'desc' : 'asc') : col.numeric ? 'desc' : 'asc'
  return (
    <th scope="col" className={base} aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        onClick={() => sort.onChange(col.key, nextDir)}
        className={`inline-flex items-center gap-1 rounded hover:text-heading focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
          active ? 'text-heading' : ''
        } ${col.numeric ? 'flex-row-reverse' : ''}`}
      >
        {col.label}
        <Arrow size={13} aria-hidden="true" className={active ? 'text-accent-ink' : 'text-subtle'} />
      </button>
    </th>
  )
}

// Table with numeric columns right-aligned, plus Previous / Next paging.
// columns: [{ key, label, numeric, format, bar, sortable }]; paging (optional): { offset, limit, total, onChange }.
// sort (optional): { by, dir, onChange(key, dir) } makes `sortable` column headers clickable.
// bar: true adds a slim in-cell bar so rows can be compared at a glance.
// showRank adds a rank badge counting from the first row of the current page.
// isMuted (optional): row -> true for rows that are not a real item (e.g. "No salon recorded"):
// grey text and no rank.
export default function DataTable({ columns, rows, rowKey, paging, sort, showRank = false, isMuted }) {
  // No paging (short tables): every row shows and there is no Previous / Next footer
  const { offset, limit, total, onChange } = paging ?? { offset: 0, limit: rows.length, total: rows.length }
  const from = total === 0 ? 0 : offset + 1
  const to = Math.min(offset + limit, total)

  return (
    <div>
      {/* On narrow screens the table scrolls sideways inside its panel instead of wrapping names.
          table-surface: rows of small numbers stay nearly solid inside the glass panel. */}
      <div className="table-surface overflow-x-auto">
        {/* Compact rows (owner's choice, 4 Dec 2026): 13px text, 10px row padding */}
        <table className="w-full min-w-[560px] whitespace-nowrap text-[0.8125rem]">
          <thead>
            <tr className="border-y border-line bg-raised/70 text-left text-[0.6875rem] font-semibold uppercase tracking-wider text-subtle">
              {showRank && (
                <th scope="col" className="w-14 py-2.5 pl-5 pr-2 font-semibold">
                  Rank
                </th>
              )}
              {columns.map((col) => (
                <HeaderCell key={col.key} col={col} sort={sort} />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row, index) => {
              const muted = isMuted?.(row) ?? false
              return (
                <tr
                  key={rowKey(row, index)}
                  className={`transition-colors hover:bg-accent-subtle/40 ${muted ? 'text-subtle' : ''}`}
                >
                  {showRank && <td className="py-2.5 pl-5 pr-2">{!muted && <Rank n={offset + index + 1} />}</td>}
                  {columns.map((col, colIndex) => {
                    // render(row): a cell that needs more than its own value (e.g. a name with a tag under it)
                    const text = col.render
                      ? col.render(row)
                      : col.format
                        ? col.format(row[col.key])
                        : (row[col.key] ?? '—')
                    const first = colIndex === 0 && !col.numeric
                    // Muted rows keep the grey row colour instead of the heading colour
                    const strong = muted ? '' : 'text-heading'
                    return (
                      <td
                        key={col.key}
                        className={`px-4 py-2.5 xl:px-5 ${col.numeric ? `tabular text-right ${strong}` : ''} ${
                          first ? `font-semibold ${strong}` : ''
                        }`}
                      >
                        {col.bar ? (
                          <BarCell value={row[col.key]} max={maxOf(rows, col.key)} text={text} muted={muted} />
                        ) : (
                          text
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {paging && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-2.5 text-[0.8125rem] text-body">
          <span className="tabular">
            <span className="font-medium text-heading">
              {from}–{to}
            </span>{' '}
            of {total.toLocaleString('en-AU')} items
          </span>
          <div className="flex gap-2">
            <Button size="sm" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - limit))}>
              <ChevronLeft size={14} aria-hidden="true" /> Previous
            </Button>
            <Button size="sm" disabled={to >= total} onClick={() => onChange(offset + limit)}>
              Next <ChevronRight size={14} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
