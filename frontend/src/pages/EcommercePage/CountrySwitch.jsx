import InfoLabel from '../../components/InfoLabel.jsx'
import SegmentedControl from '../../components/SegmentedControl.jsx'
import { COUNTRIES } from '../../hooks/useCountry.js'
import { COUNTRY_HELP } from './metricHelp.js'

// Online store: Australia / All countries for the visit-based numbers (hover the label for which).
export default function CountrySwitch({ value, onChange }) {
  return (
    <div className="flex items-center gap-2">
      <InfoLabel label="Visitors from" help={COUNTRY_HELP} className="text-xs font-medium text-subtle" />
      <SegmentedControl label="Visitors from" options={COUNTRIES} value={value} onChange={onChange} />
    </div>
  )
}
