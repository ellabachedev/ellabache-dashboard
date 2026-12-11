import { Globe } from "lucide-react";
import ChangeChip from "../../components/ChangeChip.jsx";
import InfoLabel from "../../components/InfoLabel.jsx";
import { formatMoney } from "../../utils/format.js";
import { AD_HELP } from "./metricHelp.js";

// Online ads (Google + Meta) on one slim row under the ad spend block: the spend the returns below
// are based on. Salon local ads are left out there because they bring salon visits, not online
// sales (owner, 11 Dec 2026).
export default function OnlineAdsRow({ kpi }) {
  return (
    // kpi-grid + data-tone: the same blue "money" icon tile as the score cards (theme/glass.css)
    <div className="kpi-grid mt-3">
      <div
        data-tone="sales"
        className="card-surface flex flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3"
      >
        <div className="flex min-w-0 items-center gap-2.5 text-[0.8125rem] font-medium text-body">
          <span className="ios-icon" aria-hidden="true">
            <Globe size={15} strokeWidth={2.1} />
          </span>
          <InfoLabel label="Online ads" help={AD_HELP.total} />
        </div>
        <span className="font-display text-lg font-bold tracking-[-0.015em] text-heading">
          {formatMoney(kpi.value)}
        </span>
        <ChangeChip
          change={kpi.change}
          previousText={formatMoney(kpi.previous)}
        />
        <span className="text-xs text-subtle sm:ml-auto">
          Google + Meta, without salon local ads · used for the returns below
        </span>
      </div>
    </div>
  );
}
