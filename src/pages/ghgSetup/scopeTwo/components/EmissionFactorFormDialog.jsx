import { useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Typography from '@mui/material/Typography';
import { PlusIcon, ZapEnergyIcon } from '@/components/icons';
import { C, noto } from '@/pages/dashboard/emission/emissionTheme';
import { componentTokens } from '@/theme';
import { DialogHeader } from '@/components/common/DialogHeader/DialogHeader';
import { InputCell, SelectCell } from '../../scopeOne/components/cells';
import { useTabDropdown } from '../../scopeOne/hooks/useTabDropdown';

const t = componentTokens;
const label = { fontFamily: noto, fontSize: 11, fontWeight: 600, color: t.text.label, mb: '6px' };

const BLANK_ROW = {
  steamSource: '',
  fuelUsed: '',
  steamCapacity: '',
  steamTemperature: '',
  steamPressure: '',
  powerOutput: '',
  steamEffn: '80', // Angular's defaults for a new row
  powerEffn: '35',
};

const isComplete = (r) => Object.values(r).every((v) => v !== '' && v !== null && v !== undefined);

/**
 * "Steam Emission Factor Calculation Form" (steam, "Direct line factors available = No") - port of
 * Angular's EmissionFactorFormComponent: one row per supplier-side steam source (source, fuel,
 * capacity, temperature, pressure, power output, steam / power efficiency) from which the backend
 * derives the steam emission factors. The rows can be copied from another site-level "No" entry.
 * Angular offers no way to delete a row (the button is commented out) - same here. Mount only while
 * open. `onSubmit(rows)`; the row stores them as a JSON array string in `streamData`.
 */
export const EmissionFactorFormDialog = ({
  streamData,
  uomName,
  defaultFactors,
  onClose,
  onSubmit,
}) => {
  const [rows, setRows] = useState(() =>
    Array.isArray(streamData) ? streamData.map((r) => ({ ...BLANK_ROW, ...r })) : []
  );
  const [picked, setPicked] = useState('');

  const steamQ = useTabDropdown('Steam');
  const fuelQ = useTabDropdown('Stationary');
  const steamSources = useMemo(
    () => (steamQ.data ?? []).filter((x) => x.type === 'Steam Source'),
    [steamQ.data]
  );
  const fuels = useMemo(() => (fuelQ.data ?? []).filter((x) => x.type === 'Fuel'), [fuelQ.data]);

  const patch = (i, p) => setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const canAdd = rows.length === 0 || isComplete(rows[rows.length - 1]);

  const pick = (name) => {
    const item = defaultFactors.find((f) => f.name === name);
    setPicked(name);
    if (item && Array.isArray(item.streamData)) {
      setRows(item.streamData.map((r) => ({ ...BLANK_ROW, ...r })));
    }
  };

  const headers = [
    'Steam Source',
    'Fuel Used',
    `Steam Capacity: ${uomName || '-'}`,
    'Steam Temperature: °C',
    'Steam Pressure: kg/cm2g',
    'Power Output: MWh',
    'Steam Effn: %',
    'Power Effn: %',
  ];

  const num = (i, key) => (
    <InputCell type="number" value={rows[i][key]} onChange={(v) => patch(i, { [key]: v })} />
  );

  return (
    <Dialog open onClose={onClose} maxWidth="lg" fullWidth>
      <DialogHeader
        icon={<ZapEnergyIcon size={17} />}
        title="Steam Emission Factor Calculation Form"
        subtitle="Supplier-side steam sources used to calculate the emission factors"
      />
      <DialogContent sx={{ p: '18px 24px 6px !important' }}>
        {defaultFactors.length > 0 && (
          <Box sx={{ mb: '16px', maxWidth: 360 }}>
            <Typography sx={label}>
              Select Default Emission Factor (or fill the form below)
            </Typography>
            <SelectCell
              options={defaultFactors.map((f) => ({ id: f.name, name: f.name }))}
              value={picked}
              onChange={pick}
              searchable
            />
          </Box>
        )}

        <Box
          sx={{
            overflowX: 'auto',
            border: `1px solid ${C.cardBorder}`,
            borderRadius: '12px',
          }}
        >
          <Box
            component="table"
            sx={{ width: '100%', minWidth: 1000, borderCollapse: 'separate', borderSpacing: 0 }}
          >
            <thead>
              <tr>
                {headers.map((h) => (
                  <Box
                    component="th"
                    key={h}
                    sx={{
                      bgcolor: C.headBg,
                      color: C.subtle,
                      fontFamily: noto,
                      fontSize: 10.5,
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      textAlign: 'left',
                      p: '10px 12px',
                      borderBottom: `1px solid ${C.divider}`,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </Box>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <Box
                    component="td"
                    colSpan={headers.length}
                    sx={{
                      p: '22px',
                      textAlign: 'center',
                      fontFamily: noto,
                      fontSize: 12.5,
                      color: C.faint,
                    }}
                  >
                    No data available
                  </Box>
                </tr>
              )}
              {rows.map((r, i) => (
                // Rows have no id; they only ever append here, so the index is a stable key.
                <tr key={`row-${i}`}>
                  <Box component="td" sx={{ p: '8px 12px', minWidth: 150 }}>
                    <SelectCell
                      options={steamSources}
                      value={r.steamSource}
                      onChange={(id) => patch(i, { steamSource: id })}
                    />
                  </Box>
                  <Box component="td" sx={{ p: '8px 12px', minWidth: 170 }}>
                    <SelectCell
                      options={fuels}
                      value={r.fuelUsed}
                      onChange={(id) => patch(i, { fuelUsed: id })}
                      searchable
                    />
                  </Box>
                  {[
                    'steamCapacity',
                    'steamTemperature',
                    'steamPressure',
                    'powerOutput',
                    'steamEffn',
                    'powerEffn',
                  ].map((key) => (
                    <Box component="td" key={key} sx={{ p: '8px 12px', minWidth: 110 }}>
                      {num(i, key)}
                    </Box>
                  ))}
                </tr>
              ))}
            </tbody>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: '10px' }}>
          <Button
            type="button"
            variant="outlined"
            size="small"
            startIcon={<PlusIcon size={13} />}
            disabled={!canAdd}
            onClick={() => setRows((prev) => [...prev, { ...BLANK_ROW }])}
          >
            Add row
          </Button>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px 20px', gap: '8px' }}>
        <Button type="button" variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={() => onSubmit(rows)}>
          OK
        </Button>
      </DialogActions>
    </Dialog>
  );
};
