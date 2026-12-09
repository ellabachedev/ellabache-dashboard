import { ChevronLeft, ChevronRight, CornerDownRight } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/Button.jsx'
import ChartCard from '../../components/ChartCard.jsx'
import SearchInput from '../../components/SearchInput.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { TableSkeleton } from '../../components/Skeleton.jsx'
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js'
import { formatDate } from '../../utils/format.js'
import { SOURCE_TAG } from '../../utils/salesPageConfig.js'
import { CATEGORIES, CATEGORY_LABELS } from './npsConfig.js'
import { useNpsComments } from './useNps.js'

const PAGE_SIZE = 10

// Score badge tint: green for promoters, grey for passives, red for detractors (with the word too).
const BADGE = {
  promoter: 'bg-success-subtle text-success-ink',
  passive: 'bg-raised text-body',
  detractor: 'bg-danger-subtle text-danger-ink',
}

// What people wrote, newest first: score, group, comment and our reply. No names or emails.
export default function CommentsSection({ filters }) {
  const [category, setCategory] = useState('')
  const [offset, setOffset] = useState(0)
  const [searchText, setSearchText] = useState('')
  const search = useDebouncedValue(searchText.trim())

  // Back to the first page when the dates, group or search change.
  const inputs = `${JSON.stringify(filters)}|${category}|${search}`
  const [inputsSeen, setInputsSeen] = useState(inputs)
  if (inputsSeen !== inputs) {
    setInputsSeen(inputs)
    setOffset(0)
  }

  const query = useNpsComments(filters, { category, search, limit: PAGE_SIZE, offset })

  return (
    <section>
      <SectionTitle title="What customers said" note="Newest first. Names and emails are not shown." tags={[SOURCE_TAG]}>
        <SegmentedControl label="Group" options={CATEGORIES} value={category} onChange={setCategory} />
      </SectionTitle>
      <ChartCard
        title="Comments"
        subtitle="Score, comment and our reply"
        query={query}
        skeleton={<TableSkeleton rows={5} />}
        isEmpty={(data) => data.total_rows === 0}
        emptyMessage={search ? `No comments mention “${search}”.` : 'No answers in these dates.'}
        actions={<SearchInput value={searchText} onChange={setSearchText} placeholder="Search comments" />}
        flush
      >
        {(data) => (
          <div>
            <ul className="divide-y divide-line">
              {data.rows.map((row, index) => (
                <li key={`${row.answered_at}-${index}`} className="px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className={`rounded-full px-2 py-0.5 font-semibold tabular ${BADGE[row.category]}`}>
                      {row.score} · {CATEGORY_LABELS[row.category]}
                    </span>
                    <span className="text-subtle">{formatDate(row.answered_at.slice(0, 10))}</span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line text-[0.8125rem] leading-5 text-heading">
                    {row.comment ?? <span className="text-subtle">No comment</span>}
                  </p>
                  {row.reply && (
                    <p className="mt-1.5 flex gap-1.5 text-xs leading-5 text-body">
                      <CornerDownRight size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-subtle" />
                      <span>
                        <span className="font-semibold">Our reply:</span> {row.reply}
                      </span>
                    </p>
                  )}
                </li>
              ))}
            </ul>
            <Paging offset={offset} total={data.total_rows} onChange={setOffset} />
          </div>
        )}
      </ChartCard>
    </section>
  )
}

// "1–10 of 48 comments" with Previous / Next.
function Paging({ offset, total, onChange }) {
  const to = Math.min(offset + PAGE_SIZE, total)
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-2.5 text-[0.8125rem] text-body">
      <span className="tabular">
        <span className="font-medium text-heading">
          {offset + 1}–{to}
        </span>{' '}
        of {total.toLocaleString('en-AU')} comments
      </span>
      <div className="flex gap-2">
        <Button size="sm" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - PAGE_SIZE))}>
          <ChevronLeft size={14} aria-hidden="true" /> Previous
        </Button>
        <Button size="sm" disabled={to >= total} onClick={() => onChange(offset + PAGE_SIZE)}>
          Next <ChevronRight size={14} aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
