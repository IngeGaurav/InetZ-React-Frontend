import { api } from '@/api/helpers';
import { endpoints } from '@/api/endpoints';

/**
 * Top-bar Help menu API calls (docs/TOPBAR_ANALYSIS.md A.3). The two downloads come back as
 * binary (not the `{ status, data }` envelope), so they are fetched as Blobs; the upload returns
 * the usual envelope.
 */
export const helpService = {
  // The Help Manual as a PDF Blob (served inline, never cached).
  getHelpPdf: () => api.get(endpoints.general.helpPdf, undefined, { responseType: 'blob' }),

  // The change-log / audit workbook as an .xlsx Blob (SUPER_ADMIN only in the UI).
  getChangeLog: () => api.get(endpoints.general.changeLog, undefined, { responseType: 'blob' }),

  /**
   * Update one emission-factor database from an Excel workbook (upsert by fuel name) (`database` is the backend's key,
   * e.g. 'IPCC_Stationary'). The backend answers HTTP 200 with a body `status` of 200 or 400.
   */
  uploadDatabase: async (file, database) => {
    const body = new FormData();
    body.append('file', file);
    body.append('database', database);
    const res = await api.upload(endpoints.database.upload, body);
    if (res?.status !== 200) {
      const error = new Error('Database upload failed');
      error.serverMessage = typeof res?.data === 'string' ? res.data : '';
      throw error;
    }
    return res.data;
  },
};
