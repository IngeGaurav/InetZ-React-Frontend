import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { customizeService } from '@/services/customizeService';
import { emissionDashboardService } from '@/services/emissionDashboardService';
import { queryKeys } from '@/constants/queryKeys';
import { selectCurrentUser } from '@/redux/slices/authSlice';
import { hasDashboardAccess, isWriteAccess } from '@/utils/accessUtils';
import { CUSTOM_KEY, FACTORS, rowKey } from '../customizeData';

export const ALL = 'All';

const unique = (rows, key) => [
  ...new Set(rows.map((r) => r[key]).filter((v) => v && String(v).trim())),
];

/**
 * Data, filters, edits and mutations for /GHG_setup/customize (docs/GHG_setup/CUSTOMIZE_ANALYSIS.md).
 * - rows: the server rows; `edits` overlay the custom-factor values typed by the user (by row key),
 *   so filtering never loses an edit; Save posts ALL rows (Angular posts the whole table).
 * - filters: Site / Plant / Fuel / Type, each "All" or an exact value. The Plant / Fuel / Type lists
 *   follow the chosen site, and changing the site resets the other three.
 */
export function useCustomizeData() {
  const queryClient = useQueryClient();
  const user = useSelector(selectCurrentUser);

  const rowsQ = useQuery({
    queryKey: queryKeys.ghgSetup.customise(),
    queryFn: customizeService.getRows,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false, // a refetch would replace what the user is typing
  });
  const sitesQ = useQuery({
    queryKey: queryKeys.emissionDashboard.sites(),
    queryFn: emissionDashboardService.getSites,
  });
  const hasRunQ = useQuery({
    queryKey: queryKeys.ghgSetup.runDetails(),
    queryFn: customizeService.hasRun,
    staleTime: 0,
  });
  // Checked on load and polled every 4 s only while a run is in progress (< 98 %), as Angular.
  const progressQ = useQuery({
    queryKey: queryKeys.ghgSetup.progress(),
    queryFn: customizeService.getProgress,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchInterval: (query) => (Number(query.state.data) < 98 ? 4000 : false),
  });

  const rows = useMemo(() => rowsQ.data ?? [], [rowsQ.data]);
  const progress = progressQ.data === undefined ? null : Number(progressQ.data);
  const showProgress = progress !== null && progress < 98;

  const [edits, setEdits] = useState({});
  const [filters, setFilters] = useState({ site: ALL, plant: ALL, fuel: ALL, type: ALL });

  // Sites the user can write to (Angular's `siteDropDown`).
  const siteOptions = useMemo(
    () => (sitesQ.data ?? []).filter((s) => isWriteAccess(user, s.id)).map((s) => s.name),
    [sitesQ.data, user]
  );

  const inSite = useMemo(
    () =>
      filters.site === ALL ? rows : rows.filter((r) => r.site?.trim() === filters.site.trim()),
    [rows, filters.site]
  );
  const plantOptions = useMemo(() => unique(inSite, 'plant'), [inSite]);
  const fuelOptions = useMemo(() => unique(inSite, 'fuel'), [inSite]);
  const typeOptions = useMemo(() => unique(inSite, 'type'), [inSite]);

  const visibleRows = useMemo(
    () =>
      inSite.filter(
        (r) =>
          (filters.plant === ALL || r.plant === filters.plant) &&
          (filters.fuel === ALL || r.fuel === filters.fuel) &&
          (filters.type === ALL || r.type === filters.type)
      ),
    [inSite, filters.plant, filters.fuel, filters.type]
  );

  const setFilter = (name, value) =>
    setFilters((prev) =>
      name === 'site'
        ? { site: value, plant: ALL, fuel: ALL, type: ALL }
        : { ...prev, [name]: value }
    );

  const getCustom = (row, factor) => {
    const edited = edits[rowKey(row)]?.[factor];
    return edited !== undefined ? edited : row[CUSTOM_KEY[factor]];
  };
  const setCustom = (row, factor, value) =>
    setEdits((prev) => ({ ...prev, [rowKey(row)]: { ...prev[rowKey(row)], [factor]: value } }));

  // The full table as it will be posted: edits applied, empty custom values as null.
  const buildPayload = () =>
    rows.map((row) => {
      const out = { ...row };
      FACTORS.forEach((f) => {
        const v = getCustom(row, f);
        out[CUSTOM_KEY[f]] = v === '' || v === null || v === undefined ? null : Number(v);
      });
      return out;
    });

  const saveMutation = useMutation({
    mutationFn: () => customizeService.saveRows(buildPayload()),
    onSuccess: () => toast.success('Data saved successfully.'),
    onError: (e) => toast.error(e?.serverMessage || 'Could not save the custom factors.'),
  });

  const refreshProgress = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.ghgSetup.progress() });

  return {
    canRecalculate: hasDashboardAccess(user),
    // Angular: "Complete Setup" while no calculation run exists yet, else "Recalculate Emissions".
    recalcLabel: hasRunQ.data === false ? 'Complete Setup' : 'Recalculate Emissions',
    isLoading: rowsQ.isPending,
    isError: rowsQ.isError,
    refetch: rowsQ.refetch,
    rows,
    visibleRows,
    filters,
    setFilter,
    options: { site: siteOptions, plant: plantOptions, fuel: fuelOptions, type: typeOptions },
    getCustom,
    setCustom,
    save: saveMutation.mutate,
    isSaving: saveMutation.isPending,
    progress,
    showProgress,
    refreshProgress,
  };
}
