import { useQuery } from '@tanstack/react-query';
import { emissionsService } from '@/services/emissionsService';
import { queryKeys } from '@/constants/queryKeys';

/**
 * Dropdown rows for one Scope 1 tab: `general/dropdown?tabName=<tab>[&type=<type>]`. Returns the
 * raw list; callers filter by `type` / `subType` / `parentType` exactly as Angular does. Cached for a
 * while — these lists change only when the organisation's emission-factor database does.
 */
export const useTabDropdown = (tab, type) =>
  useQuery({
    queryKey: queryKeys.ghgSetup.tabDropdown(tab, type),
    queryFn: () => emissionsService.getDropdownByTab(tab, type),
    staleTime: 5 * 60 * 1000,
  });
