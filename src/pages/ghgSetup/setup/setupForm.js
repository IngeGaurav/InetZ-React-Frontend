// Form definition for GHG Setup → Setup: option lists, validation, load/save mapping. A port of
// Angular's OrganizationFormComponent (docs/GHG_setup/SETUP_ANALYSIS.md). Validation is exactly
// Angular's — "required" (non-empty, whitespace allowed) on every field, Equity Share required only
// for the Equity boundary; there is deliberately NO email/phone/share format check (B.7).
import { z } from 'zod';
import { findDialCode } from '@/constants/countryDialCodes';

export const GWP_OPTIONS = [
  { label: 'AR4', value: 'ar4' },
  { label: 'AR5', value: 'ar5' },
  { label: 'AR6', value: 'ar6' },
];
// Angular's fixed list: 2015 … 2024 (ten entries, not tied to the current year — B.8).
export const BASELINE_YEARS = Array.from({ length: 10 }, (_, i) => String(2015 + i));
export const BOUNDARY_OPTIONS = ['Equity', 'Operational', 'Financial'];
export const EQUITY = 'Equity';

export const EMPTY_ADDRESS = {
  addressLine1: '',
  addressLine2: '',
  city: '',
  country: '',
  zipCode: '',
};
const ADDRESS_KEYS = Object.keys(EMPTY_ADDRESS);

export const DEFAULT_VALUES = {
  name: '',
  address: '', // required-marker only: the address line 1 (or, after the dialog, the JSON) — B.4
  contactPerson: '',
  designation: '',
  phone: '',
  county: '', // country dropdown id (number) as string
  dbType: '', // emission-factor database dropdown id as string
  gwp: '',
  baselineYear: '',
  boundy: '',
  share: '',
  email: '',
  code: '',
};

const required = (message = 'Field is required.') => z.string().min(1, message);

export const setupFormSchema = z
  .object({
    name: required(),
    address: required(),
    contactPerson: required(),
    designation: required(),
    phone: required(),
    county: required(),
    dbType: required(),
    gwp: required(),
    baselineYear: required(),
    boundy: required(),
    share: z.string(),
    email: required(),
    code: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.boundy === EQUITY && !v.share) {
      ctx.addIssue({ code: 'custom', path: ['share'], message: 'Field is required.' });
    }
  });

export const addressDialogSchema = z.object({
  addressLine1: required(),
  addressLine2: required(), // required in the in-page dialog Angular actually uses (B.5)
  city: required(),
  country: required(),
  zipCode: required(),
});

// `address` is stored as a JSON string of the five parts. A malformed value must not break the
// page (Angular's JSON.parse would throw and leave the form empty) — it becomes an empty address.
export const parseAddress = (raw) => {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (parsed && typeof parsed === 'object') {
      return Object.fromEntries(ADDRESS_KEYS.map((k) => [k, String(parsed[k] ?? '')]));
    }
  } catch {
    // fall through
  }
  return { ...EMPTY_ADDRESS };
};

const str = (v) => (v === null || v === undefined ? '' : String(v));

/**
 * `general/organisation` row → { values, addressParts } for the form. As Angular's setFormValues:
 * the dial code comes from the ADDRESS's country (not the Country dropdown), `address` carries only
 * line 1, and a hidden Equity Share keeps its stored value.
 */
export const orgToFormState = (org) => {
  const addressParts = parseAddress(org.address);
  return {
    addressParts,
    values: {
      name: str(org.name),
      address: addressParts.addressLine1,
      contactPerson: str(org.contactPerson),
      designation: str(org.designation),
      phone: str(org.phone),
      county: str(org.county),
      dbType: str(org.dbType),
      gwp: str(org.gwp),
      baselineYear: str(org.baselineYear),
      boundy: str(org.boundy),
      share: str(org.share),
      email: str(org.email),
      code: findDialCode(addressParts.country) ?? '',
    },
  };
};

// POST body exactly as Angular's submitForm() builds it: every form field (including the UI-only
// `code`, which the backend ignores), dbType/county as numbers, `address` as the JSON of the five
// parts, and `id` only when an organisation already exists.
export const buildPayload = (values, addressParts, orgId) => ({
  ...values,
  dbType: Number(values.dbType),
  county: Number(values.county),
  address: JSON.stringify(addressParts),
  ...(orgId !== undefined && orgId !== null ? { id: orgId } : {}),
});
