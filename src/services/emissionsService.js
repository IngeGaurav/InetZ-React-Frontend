import { api, unwrapResponseModel } from '@/api/helpers';
import { endpoints } from '@/api/endpoints';

// The backend answers HTTP 200 even when a write failed; the real result is the body's `status`
// (200 = ok, 400 = failed). Angular ignores it for most Scope 1 writes and shows "saved" anyway
// (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md B.3) — these check it and throw, with `.serverMessage`.
const assertOk = (res, fallback) => {
  if (res?.status !== 200) {
    const error = new Error(fallback);
    error.serverMessage = typeof res?.data === 'string' ? res.data : '';
    throw error;
  }
  return res.data;
};

/**
 * Scope 1 emission-source API calls (docs/GHG_setup/SCOPE_ONE_ANALYSIS.md A.3) — same endpoints
 * and payloads as Angular's EmissionApiService; every response is the `{ status, data }` envelope.
 */
export const emissionsService = {
  // → [{ site, siteId, plant, plantId, data: [row…] }] — one entry per plant, plus the site itself
  // (plantId 0) first. The GET also inserts default blending rows server-side (analysis B.12).
  getEmission: (type, siteId) =>
    api.get(endpoints.emissions.list(type, siteId)).then(unwrapResponseModel),

  // `row.type` selects the backend table; an `id` updates, none inserts.
  saveEmission: async (row) =>
    assertOk(await api.post(endpoints.emissions.save, row), 'Save failed'),

  deleteEmission: async (id, type) =>
    assertOk(await api.delete(endpoints.emissions.remove(id, type)), 'Delete failed'),

  // `general/dropdown?tabName=<tab>[&type=<type>]` → [{ id, name, type, subType, parentType, … }]
  getDropdownByTab: (tabName, type) =>
    api
      .get(endpoints.general.dropdown, type ? { type, tabName } : { tabName })
      .then(unwrapResponseModel),

  getMasterTags: () => api.get(endpoints.general.masterTags).then(unwrapResponseModel),

  // Custom fuels already used by some row: [{ customFuel, massFraction, customFuelData }]
  getCustomFuels: () => api.get(endpoints.emissions.customFuelList).then(unwrapResponseModel),

  // [{ siteId, plantId, bioBlending, ethanolBlending }]
  getBlending: () => api.get(endpoints.general.blendingValues).then(unwrapResponseModel),

  saveBlending: async (payload) =>
    assertOk(await api.post(endpoints.general.blendingValues, payload), 'Save failed'),

  // `type`: 'Mobile' | 'Process' | 'Fugitive'. `date` = yyyy-MM-dd the sheet's values apply from.
  uploadExcel: async (type, siteId, file, date) => {
    const body = new FormData();
    body.append('file', file);
    body.append('date', date);
    return assertOk(
      await api.upload(endpoints.emissions.upload(type, siteId), body),
      'Upload failed'
    );
  },

  // Template workbook as a Blob. `name` is the backend's key: 'Mobile' | 'Pocess' | 'Fugitive'.
  downloadTemplate: (name) =>
    api.get(endpoints.general.template, { name }, { responseType: 'blob' }),

  // [{ country: <country name>, state: <grid name>, co2, ch4, n2o, co2e }] - the grids a country offers
  getCountryStates: () => api.get(endpoints.general.countryState).then(unwrapResponseModel),

  // Steam enthalpy in kcal/kg for a temperature (°C) and pressure (kg/cm²g).
  calculateEnthalpy: (temperature, pressure) =>
    api.get(endpoints.general.enthalpy, { temperature, pressure }).then(unwrapResponseModel),

  getRunDate: () => api.get(endpoints.general.runDate).then(unwrapResponseModel),

  // Destructive: deletes calculation history / raw data / outputs from `date` and recalculates.
  completeSetup: async (date) =>
    assertOk(await api.get(endpoints.general.completeSetup, { date }), 'Recalculation failed'),
};
