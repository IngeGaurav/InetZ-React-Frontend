import { useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { InfoTip } from '@/components/common/InfoTip/InfoTip';
import { CheckIcon, MapPinIcon } from '@/components/icons';
import { findDialCode } from '@/constants/countryDialCodes';
import { C, dm, noto } from '@/pages/dashboard/emission/emissionTheme';
import { cardSx } from '@/pages/dashboard/emission/components/ChartCard';
import { componentTokens } from '@/theme';
import { AddressDialog } from './AddressDialog';
import {
  BASELINE_YEARS,
  BOUNDARY_OPTIONS,
  DEFAULT_VALUES,
  EMPTY_ADDRESS,
  EQUITY,
  GWP_OPTIONS,
  buildPayload,
  orgToFormState,
  setupFormSchema,
} from '../setupForm';

const t = componentTokens;

// Help text per field — Angular's tooltips, verbatim (a string, or a list of bullets).
const TIPS = {
  name: 'Enter organization name. This will used in annual and monthly reports',
  address: 'Enter organization address. This address will be updated in annual report',
  contactPerson: 'Enter name of contact person. This name will be updated in annual report',
  designation: 'Enter designation of contact person. This will be updated in annual report.',
  email: 'Enter email of contact person. This email will be updated in annual report.',
  county:
    'Enter country where the organization is registered. This country will be updated in annual report and also used for selecting default emission factors for electricity related scope 2 emission.',
  phone:
    'Enter contact number of the contact person. This phone number will be updated in annual report.',
  dbType: [
    'Emission factor quantifies the GHG emitted in atmosphere by a specific activity.',
    'Select the emission factor database relevant to your Country/Organization.',
    'Currently, separate sets of emission factors published by IPPC, EPA and DEFRA are available for selection.',
  ],
  gwp: [
    'GWP is a measure of how much energy the emission of 1 ton of a gas will absorb over a given period of time, relative to the emission of 1 ton of carbon dioxide (CO2).',
    'Select the latest available GWP version.',
  ],
  baselineYear: [
    'The emissions calculated for baseline year are used as a reference point to measure and track greenhouse gas (GHG) emissions reductions over time.',
    'Baseline year can be set based on best guess during initial setup. Baseline year can be changed once emission values till recent year is calculated and analyzed.',
    'Baseline year cannot be earlier than 2015.',
  ],
  boundy: [
    'Organizational boundaries define the operations and facilities that will be included in the organizations GHG emissions.',
    'If Equity Control is selected, emissions in proportion to equity share will be allotted to organization/site. For Financial and Operational control entire emissions will be allotted to relevant organization/site.',
  ],
  // Angular's Equity Share tooltip is the organisation-details text (copy-paste slip) — kept
  // verbatim for parity; flagged in docs/GHG_setup/SETUP_ANALYSIS.md B.9.
  share:
    'The Organization name, address, contact person name, Designation, email id, contact number will be used for updating the annual GHG report.',
};

// One form row: label + help on the left, control on the right (design handoff: label column
// minmax(150px,.85fr), control column minmax(0,1.4fr), dashed divider between rows).
const Row = ({ label, tip, error, last, children }) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: 'minmax(150px, 0.85fr) minmax(0, 1.4fr)',
      alignItems: 'start',
      gap: '8px 16px',
      py: '7px',
      borderBottom: last ? 'none' : `1px dashed ${C.rowLine}`,
    }}
  >
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0, minHeight: 38 }}>
      <Typography
        component="span"
        sx={{ fontFamily: noto, fontSize: 13, fontWeight: 600, color: C.body }}
      >
        {label}
      </Typography>
      {tip && <InfoTip title={label} text={tip} />}
    </Box>
    <Box sx={{ minWidth: 0 }}>
      {children}
      {error && (
        <Typography sx={{ fontFamily: noto, fontSize: 11.5, color: C.error, mt: '4px' }}>
          {error}
        </Typography>
      )}
    </Box>
  </Box>
);

const Section = ({ title, children }) => (
  <Box sx={{ ...cardSx, p: '16px 20px 8px' }}>
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: '9px',
        pb: '12px',
        mb: '6px',
        borderBottom: `1px solid ${C.divider}`,
      }}
    >
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: C.orange, flexShrink: 0 }} />
      <Typography
        component="h3"
        sx={{ m: 0, fontFamily: dm, fontSize: 14, fontWeight: 700, color: t.text.title }}
      >
        {title}
      </Typography>
    </Box>
    {children}
  </Box>
);

/**
 * GHG Setup → Setup form — port of Angular's OrganizationFormComponent `organizationForm`,
 * laid out per the approved design handoff (two section cards, footer with Confirm). Logic and
 * validation: docs/GHG_setup/SETUP_ANALYSIS.md. Mounted only after the organisation + dropdowns
 * have loaded, and re-keyed on each refetch so a save re-seeds the form from the server row.
 * `saved` shows the "Settings saved" note; `onEdit` clears it when the user changes anything.
 */
export const SetupForm = ({ org, databases, countries, isSaving, saved, onEdit, onSave }) => {
  const initial = useMemo(
    () => (org ? orgToFormState(org) : { values: DEFAULT_VALUES, addressParts: EMPTY_ADDRESS }),
    [org]
  );
  const [addressParts, setAddressParts] = useState(initial.addressParts);
  const [addressOpen, setAddressOpen] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    subscribe,
    formState: { errors, isValid, isDirty, touchedFields, submitCount },
  } = useForm({
    resolver: zodResolver(setupFormSchema),
    defaultValues: initial.values,
    mode: 'onChange',
  });

  const boundy = useWatch({ control, name: 'boundy' });

  // Any edit hides the "Settings saved" note.
  useEffect(() => {
    return subscribe({ formState: { values: true }, callback: () => onEdit?.() });
  }, [subscribe, onEdit]);

  const err = (name) =>
    touchedFields[name] || submitCount > 0 ? errors[name]?.message : undefined;

  const countryName = (id) => countries.find((c) => String(c.id) === String(id))?.name;
  const dbName = (id) => databases.find((d) => String(d.id) === String(id))?.name;

  // Dropdown component works on plain strings: map id/value <-> label per field.
  const choice = ({ name, options, toLabel, fromLabel, placeholder, onPick }) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Dropdown
          options={options}
          value={toLabel(field.value) || placeholder}
          width="100%"
          onChange={(label) => {
            field.onChange(fromLabel(label));
            field.onBlur();
            onPick?.(label);
          }}
        />
      )}
    />
  );

  const text = (name, props = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => <TextField {...field} {...props} />}
    />
  );

  const submit = handleSubmit((values) => onSave(buildPayload(values, addressParts, org?.id)));

  // The dialog is a sibling of the <form>, not a child: React bubbles its submit event through the
  // component tree, so nested inside it would also submit this form.
  return (
    <>
      <Box
        component="form"
        noValidate
        onSubmit={submit}
        sx={{ maxWidth: 1400, mx: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(440px, 1fr))',
            gap: '12px',
            alignItems: 'start',
          }}
        >
          <Section title="Organisation details">
            <Row label="Organization Name" tip={TIPS.name} error={err('name')}>
              {text('name', { placeholder: 'Organization Name' })}
            </Row>

            <Row label="Address" tip={TIPS.address} error={err('address')}>
              <Box sx={{ display: 'flex', gap: '8px' }}>
                <TextField
                  value={addressParts.addressLine1.substring(0, 30)}
                  placeholder="Click button to enter address"
                  slotProps={{ input: { readOnly: true } }}
                />
                <ButtonBase
                  type="button"
                  title="Edit address"
                  aria-label="Edit address"
                  onClick={() => setAddressOpen(true)}
                  sx={{
                    width: 38,
                    height: 38,
                    flexShrink: 0,
                    bgcolor: t.chrome.iconTileBg,
                    border: `1px solid ${t.tint.orangeBorder}`,
                    borderRadius: '8px',
                    color: C.orangeDeep,
                    '&:hover': { bgcolor: t.chrome.tonalHover, color: C.copper },
                  }}
                >
                  <MapPinIcon size={17} />
                </ButtonBase>
              </Box>
            </Row>

            <Row label="Contact Person" tip={TIPS.contactPerson} error={err('contactPerson')}>
              {text('contactPerson', { placeholder: 'Contact Person' })}
            </Row>

            <Row label="Designation" tip={TIPS.designation} error={err('designation')}>
              {text('designation', { placeholder: 'Designation' })}
            </Row>

            <Row label="Email" tip={TIPS.email} error={err('email')}>
              {text('email', { type: 'email', placeholder: 'Email' })}
            </Row>

            <Row label="Country" tip={TIPS.county} error={err('county')}>
              {choice({
                name: 'county',
                options: countries.map((c) => c.name),
                toLabel: countryName,
                fromLabel: (label) => String(countries.find((c) => c.name === label)?.id ?? ''),
                placeholder: 'Select Country',
                // Picking a country fills the dial code (Angular's county valueChanges).
                onPick: (label) =>
                  setValue('code', findDialCode(label) ?? '', { shouldDirty: true }),
              })}
            </Row>

            <Row label="Contact Number" tip={TIPS.phone} error={err('phone')} last>
              <Box sx={{ display: 'grid', gridTemplateColumns: '96px minmax(0, 1fr)', gap: '8px' }}>
                {text('code', { placeholder: 'Code' })}
                {text('phone', {
                  type: 'number',
                  placeholder: 'Contact Number',
                  // Angular hides the number spinner arrows.
                  sx: {
                    '& input[type=number]': { MozAppearance: 'textfield' },
                    '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button': {
                      WebkitAppearance: 'none',
                      margin: 0,
                    },
                  },
                })}
              </Box>
            </Row>
          </Section>

          <Section title="GHG accounting settings">
            <Row label="Emission Factor Database" tip={TIPS.dbType} error={err('dbType')}>
              {choice({
                name: 'dbType',
                options: databases.map((d) => d.name),
                toLabel: dbName,
                fromLabel: (label) => String(databases.find((d) => d.name === label)?.id ?? ''),
                placeholder: 'Select Database',
              })}
            </Row>

            <Row label="GWP Version" tip={TIPS.gwp} error={err('gwp')}>
              {choice({
                name: 'gwp',
                options: GWP_OPTIONS.map((g) => g.label),
                toLabel: (v) => GWP_OPTIONS.find((g) => g.value === v)?.label,
                fromLabel: (label) => GWP_OPTIONS.find((g) => g.label === label)?.value ?? '',
                placeholder: 'Select GWP Version',
              })}
            </Row>

            <Row label="Baseline Year" tip={TIPS.baselineYear} error={err('baselineYear')}>
              {choice({
                name: 'baselineYear',
                options: BASELINE_YEARS,
                toLabel: (v) => v,
                fromLabel: (label) => label,
                placeholder: 'Select Year',
              })}
            </Row>

            <Row
              label="Organizational Boundary"
              tip={TIPS.boundy}
              error={err('boundy')}
              last={boundy !== EQUITY}
            >
              {choice({
                name: 'boundy',
                options: BOUNDARY_OPTIONS,
                toLabel: (v) => v,
                fromLabel: (label) => label,
                placeholder: 'Select Organizational Boundary',
                // Leaving Equity clears the share (Angular resets it on every boundary change).
                onPick: (label) => {
                  if (label !== EQUITY) {
                    setValue('share', '', { shouldDirty: true, shouldValidate: true });
                  }
                },
              })}
            </Row>

            {boundy === EQUITY && (
              <Row label="Equity Share, %" tip={TIPS.share} error={err('share')} last>
                {text('share', { placeholder: 'Equity Share' })}
              </Row>
            )}
          </Section>
        </Box>

        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '12px',
            pt: '4px',
          }}
        >
          {saved && (
            <Box
              role="status"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontFamily: noto,
                fontSize: 12.5,
                fontWeight: 600,
                color: t.semantic.successText,
              }}
            >
              <CheckIcon size={14} />
              Settings saved
            </Box>
          )}
          <Button
            type="submit"
            size="large"
            disabled={!isDirty || !isValid || isSaving}
            sx={{ height: 40, px: '28px' }}
          >
            {isSaving ? 'Saving…' : 'Confirm'}
          </Button>
        </Box>
      </Box>

      <AddressDialog
        open={addressOpen}
        address={addressParts}
        onClose={() => setAddressOpen(false)}
        onSave={(parts) => {
          setAddressParts(parts);
          // Angular patches the `address` control programmatically, which does NOT mark the form
          // dirty — so an address-only change leaves Confirm disabled (analysis B.4). Same here:
          // no shouldDirty.
          setValue('address', parts.addressLine1, { shouldValidate: true });
          setAddressOpen(false);
        }}
      />
    </>
  );
};
