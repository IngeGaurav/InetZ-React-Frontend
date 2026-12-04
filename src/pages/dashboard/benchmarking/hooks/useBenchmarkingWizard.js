import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { benchmarkingService } from '@/services/benchmarkingService';
import { queryKeys } from '@/constants/queryKeys';
import {
  buildEquipmentOptions,
  buildKpiOptions,
  buildActiveTags,
  resolveEquipmentSelection,
  validateTrainingPeriod,
  computeReadiness,
  getDuplicateEquipIdWarning,
  getMappingWarnings,
  todayYmd,
  addDaysYmd,
} from '../benchmarkingLogic';

export const EQUIPMENT_PLACEHOLDER = '(Select Equipment)';
export const ASSET_PLACEHOLDER = '(Select Asset)';
export const KPI_PLACEHOLDER = '(Select KPI)';
export const TAG_PLACEHOLDER = '(Select Tag)';

const defaultTrainingPeriod = () => ({
  trainingPeriodMode: 'dateRange',
  trainingFromDate: addDaysYmd(todayYmd(), -30),
  trainingToDate: todayYmd(),
  trainingDays: 30,
});

const defaultSelections = () => ({
  equipmentName: null,
  equipmentKey: null,
  equipmentId: null,
  equipmentError: null,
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
    const dup = getDuplicateEquipIdWarning(data.equipment);
    if (dup) {
      warnings.push(dup);
    }
    warnings.push(...getMappingWarnings(data.kpi, data.equipment, 'the KPI sheet'));
    warnings.push(...getMappingWarnings(data.tagDetails, data.equipment, 'Tag_details'));
    return warnings;
  }, [data]);

  const equipmentOptions = useMemo(
    () => (data ? buildEquipmentOptions(data.equipment) : []),
    [data]
  );

  const kpiResult = useMemo(
    () =>
      data && state.equipmentKey
        ? buildKpiOptions(data.kpi, state.equipmentKey)
        : { options: [], warnings: [], isEmpty: false },
    [data, state.equipmentKey]
  );

  const activeTags = useMemo(
    () => (data && state.equipmentKey ? buildActiveTags(data.tagDetails, state.equipmentKey) : []),
    [data, state.equipmentKey]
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

    kpiOptions: kpiResult.options,
    kpiWarnings: kpiResult.warnings,
    kpiIsEmpty: kpiResult.isEmpty,
    kpi: state.kpi,
    kpiDirection: kpiResult.options.find((o) => o.kpi === state.kpi)?.direction ?? null,
    selectKpi,

    activeTagsEmpty: Boolean(state.equipmentKey) && activeTags.length === 0,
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
