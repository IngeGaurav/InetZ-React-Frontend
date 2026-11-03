import { api, unwrapResponseModel } from '@/api/helpers';
import { endpoints } from '@/api/endpoints';

/**
 * GHG Setup -> Customize API calls (docs/GHG_setup/CUSTOMIZE_ANALYSIS.md A.3) - the same endpoints
 * and payloads as Angular's CustomizeViewComponent. Every response is `{ status, data }`.
 */
export const customizeService = {
  // One row per emission source of the user's accessible sites (all six emission types):
  // [{ id, type, tag, description, site, plant, fuel, co2, ch4, n2o, co2e,
  //    customCo2, customCh4, customN2o, customCo2e, … }]. `id` is unique only within a `type`.
  getRows: () => api.get(endpoints.customise).then(unwrapResponseModel),

  /**
   * Save the custom factors: the backend answers HTTP 200 whatever happens (it swallows per-row
   * errors), so the body `status` is checked here, unlike Angular which always says "saved".
   */
  saveRows: async (rows) => {
    const res = await api.post(endpoints.customise, rows);
    if (res?.status !== 200) {
      const error = new Error('Saving the custom factors failed');
      error.serverMessage = typeof res?.data === 'string' ? res.data : '';
      throw error;
    }
    return res.data;
  },

  // true when a calculation run already exists (status 200); false when none yet (status 400),
  // in which case the page offers "Complete Setup" instead of "Recalculate Emissions".
  hasRun: () => api.get(endpoints.general.runDetails).then((res) => res?.status === 200),

  // Recalculation progress 0-100 (the page shows a bar while < 98).
  getProgress: () => api.get(endpoints.general.progress).then(unwrapResponseModel),
};
