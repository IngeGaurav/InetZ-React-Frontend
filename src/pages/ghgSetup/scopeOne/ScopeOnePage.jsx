import EmissionScopePage from '../EmissionScopePage';
import { PlantFactoryIcon } from '@/components/icons';
import StationaryTab from './tabs/StationaryTab';
import MobileTab from './tabs/MobileTab';
import ProcessTab from './tabs/ProcessTab';
import FugitiveTab from './tabs/FugitiveTab';
import ProductionTab from './tabs/ProductionTab';
import { TAB_TIPS } from './scopeOneData';

// Angular's tab order and titles ("... Emission" with a help tooltip each).
const TABS = [
  {
    key: 'stationary',
    label: 'Stationary Emission',
    tip: TAB_TIPS.stationary,
    Component: StationaryTab,
  },
  { key: 'mobile', label: 'Mobile Emission', tip: TAB_TIPS.mobile, Component: MobileTab },
  { key: 'process', label: 'Process Emission', tip: TAB_TIPS.process, Component: ProcessTab },
  { key: 'fugitive', label: 'Fugitive Emission', tip: TAB_TIPS.fugitive, Component: FugitiveTab },
  { key: 'production', label: 'Production', tip: TAB_TIPS.production, Component: ProductionTab },
];

/**
 * GHG Setup -> Scope 1 Emissions (/GHG_setup/emission-scope-one) - port of Angular's
 * EmissionScopeOneComponent (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md). Page shell: ../EmissionScopePage.
 */
const ScopeOnePage = () => (
  <EmissionScopePage title="Scope 1 Emissions" icon={<PlantFactoryIcon size={19} />} tabs={TABS} />
);

export default ScopeOnePage;
