// Which sales channels the "Data source" filter leaves in, so scope text (tags, notes, titles) says
// exactly what the numbers cover. Channel names: "Salons" and "Shopify (online)" (CLAUDE.md).

// Data source values (from BigQuery) → channel.
const CHANNEL_OF_SOURCE = {
  Shopify: 'online',
  'Shortcuts Enterprise': 'salons',
  'Shortcuts POS': 'salons',
}

// dataSource: the filter's chosen values ([] or undefined = no filter = every source).
// Returns { salons, online } (true when the channel is in the data), `label` for tags
// ("Salons + Shopify (online)", "Salons", "Shopify (online)") and `text` for sentences
// ("salons and Shopify (online)", "salons", "Shopify (online)").
export function channelScope(dataSource) {
  const chosen = dataSource?.length ? dataSource.map((source) => CHANNEL_OF_SOURCE[source]) : ['salons', 'online']
  const salons = chosen.includes('salons')
  const online = chosen.includes('online')
  const names = [salons && 'Salons', online && 'Shopify (online)'].filter(Boolean)
  const words = [salons && 'salons', online && 'Shopify (online)'].filter(Boolean)
  return { salons, online, label: names.join(' + '), text: words.join(' and ') }
}

// Page settings (subtitle, section note, tags) may be plain values or functions of the scope.
export const forScope = (value, scope) => (typeof value === 'function' ? value(scope) : value)
