import { api, unwrapResponseModel } from '@/api/helpers';
import { endpoints } from '@/api/endpoints';

/**
 * GHG Setup → Setup tab API calls (docs/GHG_setup/SETUP_ANALYSIS.md A.3). Same endpoints and
 * payloads as Angular's OrganizationFormComponent; every response is the `{ status, data }`
 * envelope.
 */
export const ghgSetupService = {
  // The single organisation row, or null when none exists yet (first-time setup).
  getOrganisation: () => api.get(endpoints.general.organisation).then(unwrapResponseModel),

  // `dropdown_field` rows of one type ('Database' | 'Country') → [{ id, name, type }]
  getDropdown: (type) => api.get(endpoints.general.dropdown, { type }).then(unwrapResponseModel),

  /**
   * Create/update the organisation (insert when `id` is absent, update otherwise). Angular treats
   * ANY response as success, but the backend answers HTTP 200 with a body `status` of 400 on
   * failure — so this checks the body and throws (`.serverMessage` = body `data`), instead of
   * showing "saved" for a save that failed (analysis B.2).
   */
  saveOrganisation: async (payload) => {
    const res = await api.post(endpoints.general.organisation, payload);
    if (res?.status !== 200) {
      const error = new Error('Organisation save failed');
      error.serverMessage = typeof res?.data === 'string' ? res.data : '';
      throw error;
    }
    return res.data;
  },
};
