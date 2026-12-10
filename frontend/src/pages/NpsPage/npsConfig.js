import { Frown, Meh, MessageSquare, Smile, ThumbsUp } from 'lucide-react'
import { formatCount, formatPercent, formatPoints } from '../../utils/format.js'

// Opens on the last 30 days to yesterday, like every page (owner, 9 Dec 2026); the date picker
// can choose any dates, up to 10 years.
export const DEFAULT_PRESET = 'last-30'

// Whole-number score, e.g. 83 (NPS runs from −100 to 100).
export const formatScore = (value) => (value === null || value === undefined ? '—' : String(value))
// Share changes come as ratios (0.01 = 1 point).
const sharePoints = (change) => formatPoints(change === null || change === undefined ? change : change * 100, 1)

// Score cards (key = API field in summary). formatRate: how the change is written.
export const CARDS = [
  { key: 'nps', tone: 'rate', label: 'NPS score', icon: ThumbsUp, format: formatScore, formatRate: formatPoints },
  { key: 'responses', tone: 'orders', label: 'Answers', icon: MessageSquare, format: formatCount },
  {
    key: 'promoter_share',
    tone: 'customers',
    label: 'Promoters',
    icon: Smile,
    format: formatPercent,
    formatRate: sharePoints,
  },
  {
    key: 'passive_share',
    tone: 'customers',
    label: 'Passives',
    icon: Meh,
    format: formatPercent,
    formatRate: sharePoints,
  },
  {
    key: 'detractor_share',
    tone: 'customers',
    label: 'Detractors',
    icon: Frown,
    format: formatPercent,
    formatRate: sharePoints,
    lowerIsBetter: true,
  },
]

// Comment filter (values match the API).
export const CATEGORIES = [
  { value: '', label: 'All' },
  { value: 'promoter', label: 'Promoters' },
  { value: 'passive', label: 'Passives' },
  { value: 'detractor', label: 'Detractors' },
]
export const CATEGORY_LABELS = { promoter: 'Promoter', passive: 'Passive', detractor: 'Detractor' }
