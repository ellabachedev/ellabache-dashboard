import { CornerDownRight } from 'lucide-react'
import { useState } from 'react'
import ChartCard from '../../components/ChartCard.jsx'
import DataTable from '../../components/DataTable.jsx'
import SearchInput from '../../components/SearchInput.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { TableSkeleton } from '../../components/Skeleton.jsx'
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js'
import { formatDate } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { CATEGORIES, CATEGORY_LABELS } from './npsConfig.js'
import { useNpsComments } from './useNps.js'

const PAGE_SIZE = 15

// Score pill colours match the chart: blue promoters, grey passives, orange detractors
// (the word is always there too, so it never relies on colour alone).
const PILL = {
  promoter: 'bg-accent-subtle text-accent-ink',
  passive: 'bg-raised text-body',
  detractor: 'bg-warning-subtle text-warning-ink',
}

function ScorePill({ row }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL[row.category]}`}
    >
      <span className="tabular text-[0.8125rem] font-bold">{row.score}</span>
      <span className="font-medium">{CATEGORY_LABELS[row.category]}</span>
    </span>
  )
}

// The comment wraps (the rest of the table stays on one line), with "We replied" underneath.
// The reply text itself is not shown: it greets the customer by first name.
function CommentCell({ row }) {
  return (
    <div className="min-w-[18rem] max-w-[44rem] whitespace-normal py-0.5">
      <p className="whitespace-pre-line leading-5 text-heading">
        {row.comment ?? <span className="italic text-subtle">No comment, score only</span>}
      </p>
      {row.replied && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-subtle">
          <CornerDownRight size={13} aria-hidden="true" className="shrink-0" />
          We replied
        </p>
      )}
    </div>
  )
}

const COLUMNS = [
  {
    key: 'answered_at',
    label: 'Date',
    sortable: true,
    render: (row) => <span className="tabular text-body">{formatDate(row.answered_at.slice(0, 10))}</span>,
  },
  { key: 'score', label: 'Score', sortable: true, render: (row) => <ScorePill row={row} /> },
  { key: 'comment', label: 'Comment', render: (row) => <CommentCell row={row} /> },
]

// What people wrote: a sortable, searchable table of answers. No names or emails.
export default function CommentsSection({ filters }) {
  const [category, setCategory] = useState('')
  const [offset, setOffset] = useState(0)
  const [sort, setSort] = useState({ by: 'answered_at', dir: 'desc' })
  const [searchText, setSearchText] = useState('')
  const search = useDebouncedValue(searchText.trim())

  // Back to the first page when the dates, group, sort or search change.
  const inputs = `${JSON.stringify(filters)}|${category}|${search}|${sort.by}|${sort.dir}`
  const [inputsSeen, setInputsSeen] = useState(inputs)
  if (inputsSeen !== inputs) {
    setInputsSeen(inputs)
    setOffset(0)
  }

  const query = useNpsComments(filters, {
    category,
    search,
    limit: PAGE_SIZE,
    offset,
    sort_by: sort.by,
    sort_dir: sort.dir,
  })

  return (
    <section>
      <SectionTitle
        title="What customers said"
        note="Every answer in the dates. Names and emails are not shown."
        tags={[SOURCE_TAG]}
      >
        <SegmentedControl label="Group" options={CATEGORIES} value={category} onChange={setCategory} />
      </SectionTitle>
      <ChartCard
        title="Comments"
        subtitle="Click Date or Score to sort"
        query={query}
        skeleton={<TableSkeleton rows={6} />}
        isEmpty={(data) => data.total_rows === 0}
        emptyMessage={search ? `No comments mention “${search}”.` : 'No answers in these dates.'}
        actions={<SearchInput value={searchText} onChange={setSearchText} placeholder="Search comments" />}
        flush
      >
        {(data) => (
          // Cells line up at the top, so a long comment doesn't push the date and score down
          <div className="[&_td]:align-top">
            <DataTable
              columns={COLUMNS}
              rows={data.rows}
              rowKey={(row, index) => `${row.answered_at}-${index}`}
              sort={{ by: sort.by, dir: sort.dir, onChange: (by, dir) => setSort({ by, dir }) }}
              paging={{ offset, limit: PAGE_SIZE, total: data.total_rows, onChange: setOffset }}
            />
          </div>
        )}
      </ChartCard>
    </section>
  )
}
