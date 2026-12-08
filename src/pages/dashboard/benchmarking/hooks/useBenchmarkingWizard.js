import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { benchmarkingService } from '@/services/benchmarkingService';
import { queryKeys } from '@/constants/queryKeys';
import {
  buildEquipmentOptions,
  buildAssetOptions,
  buildKpiOptions,
  buildActiveTags,
  resolveEquipmentSelection,
  resolveAssetSelection,
  validateTrainingPeriod,
  computeReadiness,
  getDuplicateEquipIdWarning,
  getDuplicateAssetIdWarning,
  getMappingWarnings,
  todayYmd,
  addDaysYmd,
} from '../benchmarkingLogic';

export const EQUIPMENT_PLACEHOLDER = '(Select Asset Type)';
export const ASSET_PLACEHOLDER = '(Select Asset)';
export const KPI_PLACEHOLDER = '(Select KPI)';
export const TAG_PLACEHOLDER = '(Select Tag)';

const defaultTrainingPeriod = () => ({
  trainingPeriodMode: 'dateRange',
  trainingFromDate: '',
  trainingToDate: '',
  trainingDays: '',
});

const defaultSelections = () => ({
  equipmentName: null,
  equipmentKey: null,
  equipmentId: null,
  equipmentError: null,
  assetName: null,
  assetKey: null,
  assetId: null,
  assetError: null,
  kpi: null,
  loadTag: null,
  additionalTags: {},
  modelRunTime: '06:00',
  ...defaultTrainingPeriod(),
});

/**
 * Owns the whole wizard's state (PROJECT_DOCUMENTATION.md §6) plus the workbook data query. The
 * business rules themselves (dedupe, normalization, active-tag filtering, validation) live in
 * benchmarkingLogic.js — this hook only wires them to state and the cascading-reset behaviour.
 *
 * Workbook revision (2026-12-04): added Asset (scoped to the selected Equipment via Equip_type);
 * Load Tag / Additional Tags now filter Tag_details by the selected Asset's Asset_id instead of
 * by Equip_type, so choosing a different equipment OR a different asset resets them.
 */
export const useBenchmarkingWizard = () => {
  const queryClient = useQueryClient();
  const workbookQuery = useQuery({
    queryKey: queryKeys.benchmarking.workbook(),
    queryFn: () => benchmarkingService.load(),
    staleTime: Infinity,
  });

  const [state, setState] = useState(defaultSelections);

  const data = workbookQuery.data;

  const dataWarnings = useMemo(() => {
    if (!data) {
      return [];
    }
    const warnings = [];
    const dupEquip = getDuplicateEquipIdWarning(data.equipment);
    if (dupEquip) {
      warnings.push(dupEquip);
    }
    const dupAsset = getDuplicateAssetIdWarning(data.asset);
    if (dupAsset) {
      warnings.push(dupAsset);
    }

    const equipKnownKeys = new Set(
      data.equipment.map((r) => r._Equip_type_key).filter((k) => k !== null)
    );
    warnings.push(...getMappingWarnings(data.kpi, equipKnownKeys, 'the KPI sheet'));
    warnings.push(...getMappingWarnings(data.asset, equipKnownKeys, 'the Asset sheet'));

    const assetKnownKeys = new Set(
      data.asset.map((r) => r._Asset_id_key).filter((k) => k !== null)
    );
    warnings.push(
      ...getMappingWarnings(data.tagDetails, assetKnownKeys, 'Tag_details', {
        keyField: '_Asset_id_key',
        refLabel: 'Asset_id',
        refSheetLabel: 'Asset',
        warnBlank: false,
      })
    );
    return warnings;
  }, [data]);

  const equipmentOptions = useMemo(
    () => (data ? buildEquipmentOptions(data.equipment) : []),
    [data]
  );

  const assetOptions = useMemo(
    () => (data && state.equipmentKey ? buildAssetOptions(data.asset, state.equipmentKey) : []),
    [data, state.equipmentKey]
  );

  const kpiResult = useMemo(
    () =>
      data && state.equipmentKey
        ? buildKpiOptions(data.kpi, state.equipmentKey)
        : { options: [], warnings: [], isEmpty: false },
    [data, state.equipmentKey]
  );

  const activeTags = useMemo(
    () => (data && state.assetKey ? buildActiveTags(data.tagDetails, state.assetKey) : []),
    [data, state.assetKey]
  );

  const additionalTagPool = useMemo(
    () => activeTags.filter((t) => t.tagName !== state.loadTag?.tagName),
    [activeTags, state.loadTag]
  );

  const trainingValidation = useMemo(
    () =>
      validateTrainingPeriod({
        mode: state.trainingPeriodMode,
        fromDate: state.trainingFromDate,
        toDate: state.trainingToDate,
        days: state.trainingDays,
      }),
    [state.trainingPeriodMode, state.trainingFromDate, state.trainingToDate, state.trainingDays]
  );

  const readiness = computeReadiness({
    equipmentKey: state.equipmentKey,
    assetKey: state.assetKey,
    kpi: state.kpi,
    loadTag: state.loadTag,
  });

  // ── Mutators ──────────────────────────────────────────────────────────
  const selectEquipment = (name) => {
    if (!name || name === EQUIPMENT_PLACEHOLDER) {
      setState((prev) => ({ ...prev, ...defaultSelections() }));
      return;
    }
    const { key, equipId, error } = resolveEquipmentSelection(name, data?.equipment ?? []);
    setState((prev) => ({
      ...defaultSelections(),
      equipmentName: name,
      equipmentKey: key,
      equipmentId: equipId,
      equipmentError: error,
      modelRunTime: prev.modelRunTime,
    }));
  };

  const selectAsset = (name) => {
    if (!name || name === ASSET_PLACEHOLDER) {
      setState((prev) => ({
        ...prev,
        assetName: null,
        assetKey: null,
        assetId: null,
        assetError: null,
        kpi: null,
        loadTag: null,
        additionalTags: {},
      }));
      return;
    }
    const { key, assetId, error } = resolveAssetSelection(
      name,
      data?.asset ?? [],
      state.equipmentKey
    );
    setState((prev) => ({
      ...prev,
      assetName: name,
      assetKey: key,
      assetId,
      assetError: error,
      loadTag: null,
      additionalTags: {},
    }));
  };

  const selectKpi = (kpiName) => {
    const found = kpiResult.options.find((o) => o.kpi === kpiName);
    setState((prev) => ({ ...prev, kpi: found ? found.kpi : null }));
  };

  const selectLoadTag = (tag) => {
    setState((prev) => {
      const nextAdditional = { ...prev.additionalTags };
      delete nextAdditional[tag.tagName];
      return { ...prev, loadTag: tag, additionalTags: nextAdditional };
    });
  };

  const clearLoadTag = () => setState((prev) => ({ ...prev, loadTag: null }));

  // Replaces the whole selection — the chips Autocomplete (Step 4) always hands back its full
  // current value array, on every pick or chip removal alike.
  const setAdditionalTags = (tags) =>
    setState((prev) => ({
      ...prev,
      additionalTags: Object.fromEntries(tags.map((t) => [t.tagName, t])),
    }));

  const setTrainingPeriodMode = (mode) =>
    setState((prev) => ({ ...prev, trainingPeriodMode: mode }));
  const setTrainingFromDate = (ymd) => setState((prev) => ({ ...prev, trainingFromDate: ymd }));
  const setTrainingToDate = (ymd) => setState((prev) => ({ ...prev, trainingToDate: ymd }));
  const setTrainingDays = (n) => setState((prev) => ({ ...prev, trainingDays: n }));
  const setModelRunTime = (hhmm) => setState((prev) => ({ ...prev, modelRunTime: hhmm }));

  const refresh = async () => {
    setState(defaultSelections());
    await queryClient.refetchQueries({
      queryKey: queryKeys.benchmarking.workbook(),
      // Force an actual network re-read (no server mtime to watch from a static asset, so this is
      // the manual equivalent of the Streamlit app's auto-reload — see benchmarkingService.js).
      queryFn: () => benchmarkingService.load({ bypassCache: true }),
      exact: true,
    });
  };

  return {
    isLoading: workbookQuery.isLoading,
    isError: workbookQuery.isError,
    loadError: workbookQuery.error,
    sourcePath: data?.sourcePath,
    dataWarnings,

    equipmentOptions,
    equipmentName: state.equipmentName,
    equipmentKey: state.equipmentKey,
    equipmentId: state.equipmentId,
    equipmentError: state.equipmentError,
    selectEquipment,

    assetOptions,
    assetIsEmpty: Boolean(state.equipmentKey) && assetOptions.length === 0,
    assetName: state.assetName,
    assetKey: state.assetKey,
    assetId: state.assetId,
    assetError: state.assetError,
    selectAsset,

    kpiOptions: kpiResult.options,
    kpiWarnings: kpiResult.warnings,
    kpiIsEmpty: kpiResult.isEmpty,
    kpi: state.kpi,
    kpiDirection: kpiResult.options.find((o) => o.kpi === state.kpi)?.direction ?? null,
    selectKpi,

    activeTagsEmpty: Boolean(state.assetKey) && activeTags.length === 0,
    activeTags,
    loadTag: state.loadTag,
    selectLoadTag,
    clearLoadTag,

    additionalTags: state.additionalTags,
    additionalTagPool,
    setAdditionalTags,

    trainingPeriodMode: state.trainingPeriodMode,
    trainingFromDate: state.trainingFromDate,
    trainingToDate: state.trainingToDate,
    trainingDays: state.trainingDays,
    trainingValidation,
    setTrainingPeriodMode,
    setTrainingFromDate,
    setTrainingToDate,
    setTrainingDays,

    modelRunTime: state.modelRunTime,
    setModelRunTime,

    readiness,
    refresh,
    isRefreshing: workbookQuery.isFetching,
  };
};
