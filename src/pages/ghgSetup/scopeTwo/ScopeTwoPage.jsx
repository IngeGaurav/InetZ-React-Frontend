import { ZapEnergyIcon } from '@/components/icons';
import EmissionScopePage from '../EmissionScopePage';
import ElectricityTab from './tabs/ElectricityTab';
import SteamTab from './tabs/SteamTab';
import { TAB_TIPS } from './scopeTwoData';

// Angular's tab order and titles ("... Emission" with a help tooltip each).
const TABS = [
  {
    key: 'electricity',
    label: 'Electricity Emission',
    tip: TAB_TIPS.electricity,
    Component: ElectricityTab,
  },
  { key: 'steam', label: 'Steam Emission', tip: TAB_TIPS.steam, Component: SteamTab },
];

/**
 * GHG Setup -> Scope 2 Emissions (/GHG_setup/emission-scope-two) - port of Angular's
 * EmissionLayoutComponent at `#/dashboard/emission-scope-two` (docs/GHG_setup/SCOPE_TWO_ANALYSIS.md):
 * Electricity and Steam tabs of purchased-energy sources for ONE site. Page shell (site filter in
 * the title row, tabs, no-access state, recalculate-on-leave): ../EmissionScopePage.
 */
const ScopeTwoPage = () => (
  <EmissionScopePage title="Scope 2 Emissions" icon={<ZapEnergyIcon size={19} />} tabs={TABS} />
);

export default ScopeTwoPage;
