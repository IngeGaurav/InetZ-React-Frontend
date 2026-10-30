import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ghgSetupService as svc } from '@/services/ghgSetupService';
import { queryKeys } from '@/constants/queryKeys';

// The form is seeded from these once they load; a background refetch (window focus, cache
// revival) would reset whatever the user has typed, so they only load on mount / after a save.
const formSource = { refetchOnWindowFocus: false, refetchOnReconnect: false };

/**
 * Data + the save mutation for /GHG_setup/setup (docs/GHG_setup/SETUP_ANALYSIS.md). Angular loads
 * both dropdowns, then the organisation; the organisation is fetched with `gcTime: 0` so every
 * visit starts from the server's row, never a cached copy.
 */
export function useSetupData() {
  const queryClient = useQueryClient();

  const databasesQ = useQuery({
    queryKey: queryKeys.ghgSetup.dropdown('Database'),
    queryFn: () => svc.getDropdown('Database'),
    ...formSource,
  });
  const countriesQ = useQuery({
    queryKey: queryKeys.ghgSetup.dropdown('Country'),
    queryFn: () => svc.getDropdown('Country'),
    ...formSource,
  });
  const orgQ = useQuery({
    queryKey: queryKeys.ghgSetup.organisation(),
    queryFn: svc.getOrganisation,
    gcTime: 0,
    ...formSource,
  });

  // Angular filters the response by `type` client-side; the backend already does, this is cheap.
  const databases = useMemo(
    () => (databasesQ.data ?? []).filter((d) => d.type === 'Database'),
    [databasesQ.data]
  );
  const countries = useMemo(
    () => (countriesQ.data ?? []).filter((d) => d.type === 'Country'),
    [countriesQ.data]
  );

  const mutation = useMutation({
    mutationFn: svc.saveOrganisation,
    onSuccess: async () => {
      toast.success('Data saved successfully');
      // The Annual Report / Target Setting pages read the same row under their own keys.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.ghgSetup.organisation() }),
        queryClient.invalidateQueries({ queryKey: queryKeys.report.organisation() }),
      ]);
    },
    onError: (error) => {
      toast.error(error?.serverMessage || 'Could not save the organisation details.');
    },
  });

  return {
    org: orgQ.data,
    orgFetchedAt: orgQ.dataUpdatedAt,
    databases,
    countries,
    // The form needs all three to be seeded correctly (dial codes, dropdown names).
    isLoading: orgQ.isPending || databasesQ.isPending || countriesQ.isPending,
    // Saving without a successfully loaded organisation would INSERT a second organisation row
    // (the backend inserts when `id` is absent), so a load failure blocks the form.
    isError: orgQ.isError || databasesQ.isError || countriesQ.isError,
    refetch: () => {
      orgQ.refetch();
      databasesQ.refetch();
      countriesQ.refetch();
    },
    mutation,
  };
}
