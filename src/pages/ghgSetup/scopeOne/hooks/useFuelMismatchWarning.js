import { useEffect, useRef } from 'react';
import { toast } from 'sonner';

/**
 * Angular's "fuel entries need to be reset" warning (Stationary and Mobile): after a load, if any
 * saved row refers to a fuel id that is no longer in the fuel list of the current emission-factor
 * database, tell the user once per load. `data` = the server response, `fuels` = the fuel options
 * (null until loaded).
 */
export const useFuelMismatchWarning = (data, fuels) => {
  const warnedFor = useRef(null);
  useEffect(() => {
    if (!data || !fuels || warnedFor.current === data) {
      return;
    }
    warnedFor.current = data;
    const missing = data.some((plant) =>
      (plant.data ?? []).some(
        (row) => row.fuelType && !fuels.some((f) => String(f.id) === String(row.fuelType))
      )
    );
    if (missing) {
      toast.error(
        'A change in the database has been detected, and the fuel entries need to be reset.'
      );
    }
  }, [data, fuels]);
};
