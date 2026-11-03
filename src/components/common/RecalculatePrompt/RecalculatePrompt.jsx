import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog/ConfirmDialog';
import { DatePicker } from '@/components/common/DatePicker/DatePicker';
import { closeRecalcPrompt, selectRecalcPromptOpen } from '@/redux/slices/recalcSlice';
import { emissionsService } from '@/services/emissionsService';
import { queryKeys } from '@/constants/queryKeys';

const toYmd = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * "Configuration changes have been detected. Would you like to recalculate?" — port of Angular's
 * EmissionApiService.recalculatePopup() + ConfirmationDialogComponent (message + date picker,
 * default = 1 Jan of the baseline year, max = today). "Yes" calls `general/completeSetup?date=` which
 * DELETES calculation history / raw data / outputs from that date and recalculates — so the date
 * is always sent explicitly (Angular sends `date=undefined` when its dialog was never opened;
 * docs/GHG_setup/SETUP_ANALYSIS.md B.3). Mount once, in the layout.
 */
export const RecalculatePrompt = () => {
  const dispatch = useDispatch();
  const open = useSelector(selectRecalcPromptOpen);
  const [date, setDate] = useState('');

  const runDateQ = useQuery({
    queryKey: queryKeys.ghgSetup.runDate(),
    queryFn: emissionsService.getRunDate,
    enabled: open,
    staleTime: 0,
  });

  // Seed the picker with the default date whenever it arrives for an open prompt (the endpoint
  // is called getRunDate but returns 1 Jan of the organisation's baseline year). (Derived state
  // while rendering, not an effect: the date is a function of the fetched run date until edited.)
  const [seededFrom, setSeededFrom] = useState(null);
  if (open && runDateQ.data && seededFrom !== runDateQ.data) {
    setSeededFrom(runDateQ.data);
    const d = new Date(runDateQ.data);
    setDate(Number.isNaN(d.getTime()) ? '' : toYmd(d));
  }
  if (!open && seededFrom !== null) {
    setSeededFrom(null); // the next opening starts from the default date again
  }

  const mutation = useMutation({
    mutationFn: emissionsService.completeSetup,
    onSuccess: () => toast.success('Setup completed successfully.'),
    onError: (e) => toast.error(e?.serverMessage || 'Recalculation could not be started.'),
    onSettled: () => dispatch(closeRecalcPrompt()),
  });

  return (
    <ConfirmDialog
      open={open}
      title="Recalculate?"
      message="Configuration changes have been detected. Would you like to recalculate?"
      confirmLabel="Yes"
      cancelLabel="No"
      loading={mutation.isPending}
      onClose={() => dispatch(closeRecalcPrompt())}
      onConfirm={() => date && mutation.mutate(date)}
    >
      <DatePicker
        label="Recalculate from"
        value={date}
        onChange={setDate}
        max={toYmd(new Date())}
        clearable={false}
      />
    </ConfirmDialog>
  );
};
