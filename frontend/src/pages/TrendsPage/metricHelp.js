// Plain-language explanations for the Trends page. Wording only; keep in sync with docs/metrics.md.
// Note: "new" here means new to the chosen channel, which is different from the Products and
// Treatments pages (new to Ella Baché anywhere).

export const TRENDS_HELP = {
  customers: {
    term: 'Unique customers',
    text: 'Different people who bought in the chosen channel that month. Someone who buys 3 times counts once.',
  },
  new_customers: {
    term: 'New to this channel',
    text: 'People buying in the chosen channel for the first time.',
    example: 'A salon client who places their first online order counts as a new online customer.',
    note: 'Different from the Products and Treatments pages, where “new” means new to Ella Baché anywhere.',
  },
  returning_customers: {
    term: 'Returning to this channel',
    text: 'People who had bought in the chosen channel before.',
  },
}
