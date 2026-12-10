import StaleWarning from '../../components/DataUpdated.jsx'
import KpiCard, { KpiGrid } from '../../components/KpiCard.jsx'
import NoteList from '../../components/NoteList.jsx'
import SectionTitle from '../../components/SectionTitle.jsx'
import { ErrorBlock } from '../../components/StateViews.jsx'
import { KpiCardsSkeleton } from '../../components/Skeleton.jsx'

// A section of score cards for one data source: title, cards, then optional `children` (charts).
// cards: config list ({ key, label, icon, tone, format, formatRate, lowerIsBetter }); kpis = API object by key.
export default function KpiSection({ title, note, tags, query, cards, help, columns, children }) {
  return (
    <section>
      <SectionTitle title={title} note={note} tags={tags} />
      <StaleWarning status={query.data?.status} className="mb-2.5" />
      <NoteList notes={query.data?.notes} className="mb-3" />
      {query.isPending && <KpiCardsSkeleton count={cards.length} className={columns} />}
      {query.isError && <ErrorBlock error={query.error} onRetry={query.refetch} />}
      {query.data && (
        <KpiGrid className={columns}>
          {cards.map((card, index) => (
            <KpiCard
              key={card.key}
              delay={index * 100}
              label={card.label}
              help={help[card.key]}
              kpi={query.data.kpis[card.key]}
              format={card.format}
              formatRate={card.formatRate}
              lowerIsBetter={card.lowerIsBetter}
              icon={card.icon}
              tone={card.tone}
            />
          ))}
        </KpiGrid>
      )}
      {/* One error box per section: the charts below use the same data */}
      {!query.isError && children}
    </section>
  )
}
