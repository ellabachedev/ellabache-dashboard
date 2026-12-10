import { formatMoney, formatMoneyWhole } from '../../utils/format.js'
import { PLATFORMS } from './adsConfig.js'

// Totals under the campaign table, one line per platform (all campaigns, not just this page).
// "Not matched" = sales Google Analytics gave to the platform but not to a known campaign.
export default function CampaignTotals({ totals }) {
  return (
    <div className="grid gap-x-8 gap-y-1.5 border-t border-line px-5 py-3 text-[0.8125rem] text-body md:grid-cols-2">
      {totals.map((t) => (
        <p key={t.platform}>
          <span className="font-semibold text-heading">{PLATFORMS[t.platform]}</span>: spend{' '}
          <span className="tabular text-heading">{formatMoneyWhole(t.spend)}</span> · sales{' '}
          <span className="tabular text-heading">{formatMoneyWhole(t.sales)}</span>
          {t.return_per_dollar !== null && <> ({formatMoney(t.return_per_dollar)} per $1)</>}
          {t.unmatched_sales > 0 && (
            <span className="text-subtle"> · not matched to a campaign {formatMoneyWhole(t.unmatched_sales)}</span>
          )}
        </p>
      ))}
    </div>
  )
}
