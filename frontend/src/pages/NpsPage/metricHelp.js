// Plain-language explanations for the NPS page (simple words + a small example).
// Wording only; keep in sync with docs/metrics.md.

export const NPS_HELP = {
  nps: {
    term: 'NPS score',
    text: 'NPS score = % promoters − % detractors. It runs from −100 to 100.',
    example: '80 promoters, 15 passives and 5 detractors out of 100 → 80% − 5% = 75.',
    note: 'Change is in points: 85 last year and 83 now = −2 pts.',
  },
  responses: {
    term: 'Answers',
    text: 'Answers = people who answered the “How likely are you to recommend us?” survey (Stamped).',
    note: 'Usually 10 to 60 a month, so one answer can move a month’s score a lot.',
  },
  promoter_share: {
    term: 'Promoters',
    text: 'Promoters = people who scored 9 or 10: happy fans likely to recommend us.',
    example: '23 of 28 answers scored 9–10 → 82%.',
  },
  passive_share: {
    term: 'Passives',
    text: 'Passives = people who scored 7 or 8: happy but not keen to recommend us.',
    note: 'They are counted in the answers but not in the score.',
  },
  detractor_share: {
    term: 'Detractors',
    text: 'Detractors = people who scored 0 to 6: unhappy customers.',
    note: 'Fewer is better, so a fall shows in green.',
  },
}
