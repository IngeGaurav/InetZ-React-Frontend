import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { emissionsService } from '@/services/emissionsService';
import { queryKeys } from '@/constants/queryKeys';
import { markChangesDetected } from '@/redux/slices/recalcSlice';
import { selectCurrentUser } from '@/redux/slices/authSlice';
import { isWriteAccess } from '@/utils/accessUtils';

let newKey = 0;
const nextKey = () => `new-${(newKey += 1)}`;

// Server response → editable tables: one per plant, plus the site itself (plantId 0) first.
const seed = (data) =>
  (data ?? []).map((plant) => ({
    site: plant.site,
    siteId: plant.siteId,
    plant: plant.plant,
    plantId: plant.plantId,
    rows: (plant.data ?? []).map((r) => ({ ...r, _key: `row-${r.id}` })),
  }));

// UI-only fields (`isEditing` and everything prefixed `_`) must not be posted back to the backend.
const toPayload = (row) =>
  Object.fromEntries(Object.entries(row).filter(([k]) => k !== 'isEditing' && !k.startsWith('_')));

/**
 * State + actions shared by the five Scope 1 tabs (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md A.5):
 * loads `emissions/<type>/<siteId>`, keeps an editable local copy (rows switch to edit mode, new
 * rows are inserted at the top), and saves / deletes one row at a time — each followed by a refetch,
 * exactly as Angular does. A save or delete flags "changes detected" so leaving the page offers a
 * recalculation (GS-1).
 *
 * @param type        'stationary' | 'mobile' | 'process' | 'fugitive' | 'production'
 * @param siteId      site being edited (the tab is remounted per site, so this is stable)
 * @param template    (tableIndex, tables) => blank row for "Add" (Scope 2 copies defaults from the site table)
 * @param isValidRow  (row) => boolean — the tab's "required fields" rule
 * @param normalize   (payload) => payload — per-tab tweak just before POST (mobile stringifies ids)
 * @param onLoaded    (data) => void — called with each fresh server response
 */
export function useEmissionTab({ type, siteId, template, isValidRow, normalize, onLoaded }) {
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const canWrite = isWriteAccess(user, siteId);

  const query = useQuery({
    queryKey: queryKeys.ghgSetup.emissions(type, siteId),
    queryFn: () => emissionsService.getEmission(type, siteId),
    enabled: !!siteId,
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false, // a refetch replaces rows the user may be editing
  });
  const data = query.data;

  // Local copy, re-seeded whenever a fresh response arrives (derived-state pattern: no effect).
  const [local, setLocal] = useState({ src: null, tables: [] });
  const tables = local.src === data ? local.tables : seed(data);
  const update = (fn) =>
    setLocal((prev) => ({ src: data, tables: fn(prev.src === data ? prev.tables : seed(data)) }));

  const loadedRef = useRef(null);
  useEffect(() => {
    if (data && loadedRef.current !== data) {
      loadedRef.current = data;
      onLoaded?.(data);
    }
  });

  const mapRow = (ti, ri, fn) =>
    update((prev) =>
      prev.map((t, i) =>
        i === ti ? { ...t, rows: t.rows.map((r, j) => (j === ri ? fn(r) : r)) } : t
      )
    );

  const patchRow = (ti, ri, patch) => mapRow(ti, ri, (r) => ({ ...r, ...patch }));
  const startEdit = (ti, ri) => patchRow(ti, ri, { isEditing: true });

  const addRow = (ti) =>
    update((prev) =>
      prev.map((t, i) =>
        i === ti
          ? { ...t, rows: [{ ...template(i, prev), _key: nextKey(), isEditing: true }, ...t.rows] }
          : t
      )
    );
  const removeLocal = (ti, ri) =>
    update((prev) =>
      prev.map((t, i) => (i === ti ? { ...t, rows: t.rows.filter((_, j) => j !== ri) } : t))
    );

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.ghgSetup.emissions(type, siteId) });

  const saveMutation = useMutation({
    mutationFn: (payload) => emissionsService.saveEmission(payload),
    onSuccess: async () => {
      toast.success('Data saved successfully');
      dispatch(markChangesDetected());
      await refresh();
    },
    onError: (e) => toast.error(e?.serverMessage || 'Something went wrong while saving.'),
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id }) => emissionsService.deleteEmission(id, type),
    onSuccess: async () => {
      toast.success('Entry deleted successfully');
      dispatch(markChangesDetected());
      await refresh();
    },
    onError: (e) => toast.error(e?.serverMessage || 'Something went wrong while deleting.'),
  });

  const saveRow = (ti, ri) => {
    if (!canWrite) {
      return;
    }
    const table = tables[ti];
    const row = table.rows[ri];
    if (!isValidRow(row)) {
      toast.error('Please fill in all required fields before saving.');
      return;
    }
    let payload = {
      ...toPayload(row),
      siteId: Number(siteId),
      plantId: table.plantId === 0 ? null : table.plantId,
      type,
    };
    if (normalize) {
      payload = normalize(payload);
    }
    saveMutation.mutate(payload);
  };

  // Delete asks first (Angular: "Are you sure you want to delete?"); an unsaved row (no id) is
  // just dropped locally without a request.
  const [deleteTarget, setDeleteTarget] = useState(null);
  const requestDelete = (ti, ri) => canWrite && setDeleteTarget({ ti, ri });
  const confirmDelete = () => {
    const { ti, ri } = deleteTarget;
    setDeleteTarget(null);
    const row = tables[ti]?.rows[ri];
    if (!row) {
      return;
    }
    if (row.id !== undefined && row.id !== null) {
      deleteMutation.mutate({ id: row.id });
    } else {
      removeLocal(ti, ri);
      toast.success('Entry deleted successfully');
    }
  };

  return {
    canWrite,
    siteId,
    isLoading: query.isPending && !!siteId,
    isError: query.isError,
    refetch: query.refetch,
    data,
    tables,
    patchRow,
    startEdit,
    addRow,
    saveRow,
    isSaving: saveMutation.isPending,
    requestDelete,
    deleteDialog: {
      open: !!deleteTarget,
      loading: deleteMutation.isPending,
      onClose: () => setDeleteTarget(null),
      onConfirm: confirmDelete,
    },
  };
}
