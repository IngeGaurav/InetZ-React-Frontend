import { useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { ZapEnergyIcon } from '@/components/icons';
import { noto } from '@/pages/dashboard/emission/emissionTheme';
import { componentTokens } from '@/theme';
import { DialogHeader } from '@/components/common/DialogHeader/DialogHeader';
import { SelectCell } from '../../scopeOne/components/cells';

const t = componentTokens;
const label = { fontFamily: noto, fontSize: 11, fontWeight: 600, color: t.text.label, mb: '6px' };

// NOTE: the CH4 value is stored under the key `ch2` - that is the name the backend reads
// (SteamDirectLineYesModelEmpty.getCh2); do not "fix" it here.
const FIELDS = [
  ['co2', 'CO2'],
  ['ch2', 'CH4'],
  ['n2o', 'N2O'],
  ['co2e', 'CO2e'],
];
const EMPTY = { co2: '', ch2: '', n2o: '', co2e: '' };

/**
 * "Direct Line Emission Factors, kg/kWh Steam" dialog (steam, "Direct line factors available = Yes")
 * - port of Angular's EmissionFactorDialogComponent: the supplier's CO2 / CH4 / N2O / CO2e factors
 * for one steam line, optionally copied from another site-level "Yes" row. Mount only while open.
 * `onSubmit(values)`; the row stores it as a JSON string in `streamData`.
 */
export const EmissionFactorDialog = ({ streamData, defaultFactors, onClose, onSubmit }) => {
  const [values, setValues] = useState(() =>
    streamData && typeof streamData === 'object' && !Array.isArray(streamData)
      ? { ...EMPTY, ...streamData }
      : { ...EMPTY }
  );
  const [picked, setPicked] = useState('');

  const pick = (name) => {
    const item = defaultFactors.find((f) => f.name === name);
    setPicked(name);
    if (item) {
      const src = Array.isArray(item.streamData) ? item.streamData[0] : item.streamData;
      setValues({ ...EMPTY, ...src });
    }
  };

  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth>
      <DialogHeader
        icon={<ZapEnergyIcon size={17} />}
        title="Direct Line Emission Factors"
        subtitle="kg / kWh steam"
      />
      <DialogContent sx={{ p: '18px 24px 6px !important' }}>
        {defaultFactors.length > 0 && (
          <Box sx={{ mb: '16px' }}>
            <Typography sx={label}>Select Default Emission Factor</Typography>
            <SelectCell
              options={defaultFactors.map((f) => ({ id: f.name, name: f.name }))}
              value={picked}
              onChange={pick}
              searchable
            />
          </Box>
        )}
        <Box
          sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '10px' }}
        >
          {FIELDS.map(([key, text]) => (
            <TextField
              key={key}
              type="number"
              label={text}
              value={values[key]}
              onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
              slotProps={{ htmlInput: { step: 'any' } }}
            />
          ))}
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px 20px', gap: '8px' }}>
        <Button type="button" variant="outlined" onClick={onClose}>
          Close
        </Button>
        <Button type="button" onClick={() => onSubmit(values)}>
          Submit
        </Button>
      </DialogActions>
    </Dialog>
  );
};
