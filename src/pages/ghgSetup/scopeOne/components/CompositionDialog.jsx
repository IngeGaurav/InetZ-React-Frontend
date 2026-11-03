import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { toast } from 'sonner';
import { InfoTip } from '@/components/common/InfoTip/InfoTip';
import { LayersIcon } from '@/components/icons';
import { C, noto } from '@/pages/dashboard/emission/emissionTheme';
import { emissionsService } from '@/services/emissionsService';
import { queryKeys } from '@/constants/queryKeys';
import { componentTokens } from '@/theme';
import { DialogHeader } from '@/components/common/DialogHeader/DialogHeader';
import { SelectCell } from './cells';
import { nameOf } from './cellUtils';
import { FUEL_COMPONENTS } from '../scopeOneData';

const t = componentTokens;

const label = { fontFamily: noto, fontSize: 11, fontWeight: 600, color: t.text.label, mb: '6px' };

// Float noise (0.1 + 0.2) must not make a total of "1" look like "more than 1".
const EPSILON = 1e-9;
const round6 = (n) => Math.round(n * 1e6) / 1e6;

const safeJson = (s, fallback) => {
  try {
    return JSON.parse(s);
  } catch {
    return fallback;
  }
};

/**
 * Composition dialog — port of Angular's CompositionDialogComponent. Two uses:
 *  - `mode="fuel"` (stationary "Custom" fuel): a fuel name, a mass/mole-fraction UOM, the component
 *    fractions, and a list of custom fuels already defined elsewhere to start from.
 *  - `mode="leak"` (process emissions): the composition of the leak stream (no name, no list).
 * Total must not exceed 1 (it is NOT normalised). Mount only while open.
 * `onSubmit({ components, uom, customFuel })`.
 */
export const CompositionDialog = ({
  mode,
  title,
  tooltip,
  components: initialComponents,
  customFuel: initialFuel,
  uom: initialUom,
  uomList,
  onClose,
  onSubmit,
}) => {
  const isFuel = mode === 'fuel';
  const [components, setComponents] = useState(() =>
    initialComponents?.length ? initialComponents : FUEL_COMPONENTS
  );
  const [uom, setUom] = useState(initialUom ? parseInt(initialUom, 10) : '');
  const [customFuel, setCustomFuel] = useState(initialFuel ?? '');
  const [picked, setPicked] = useState('');

  const fuelsQ = useQuery({
    queryKey: queryKeys.ghgSetup.customFuels(),
    queryFn: emissionsService.getCustomFuels,
    enabled: isFuel,
    staleTime: 0,
  });
  const customFuels = fuelsQ.data ?? [];

  // As Angular: once the list arrives, a row whose fuel name matches a stored custom fuel takes
  // that fuel's saved UOM and composition (overriding what the row itself holds).
  const [appliedFrom, setAppliedFrom] = useState(null);
  if (isFuel && fuelsQ.data && appliedFrom !== fuelsQ.data) {
    setAppliedFrom(fuelsQ.data);
    const match = fuelsQ.data.find((f) => f.customFuel === initialFuel);
    if (match) {
      setUom(Number(match.massFraction));
      setComponents(safeJson(match.customFuelData, components));
    }
  }

  const pickFuel = (name) => {
    const fuel = customFuels.find((f) => f.customFuel === name);
    setPicked(name);
    if (fuel) {
      setCustomFuel(name);
      setUom(Number(fuel.massFraction));
      setComponents(safeJson(fuel.customFuelData, components));
    }
  };

  const total = components.reduce((sum, c) => sum + (Number(c.massFr) || 0), 0);
  const fractionType = nameOf(uomList, uom);

  const setFraction = (i, value) =>
    setComponents((prev) => prev.map((c, j) => (j === i ? { ...c, massFr: value } : c)));

  const submit = () => {
    if (total > 1 + EPSILON) {
      toast.error('Total should not exceed 1');
      return;
    }
    onSubmit({ components, uom, customFuel });
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogHeader icon={<LayersIcon size={17} />} title={title} />
      <DialogContent sx={{ p: '18px 24px 6px !important' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {isFuel && customFuels.length > 0 && (
            <Box>
              <Typography sx={label}>Custom Fuel List</Typography>
              <SelectCell
                options={customFuels.map((f) => ({ id: f.customFuel, name: f.customFuel }))}
                value={picked}
                onChange={pickFuel}
                searchable
              />
            </Box>
          )}

          {isFuel && (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', mb: '6px' }}>
                <Typography sx={{ ...label, mb: 0 }}>Fuel Name</Typography>
                {tooltip && <InfoTip title="Custom fuel" text={tooltip} />}
              </Box>
              <TextField
                value={customFuel}
                placeholder="Enter data"
                onChange={(e) => setCustomFuel(e.target.value)}
              />
            </Box>
          )}
          {!isFuel && tooltip && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Typography sx={{ ...label, mb: 0 }}>Composition</Typography>
              <InfoTip title="Leak stream composition" text={tooltip} />
            </Box>
          )}

          <Box>
            <Typography sx={label}>UOM</Typography>
            <SelectCell options={uomList} value={uom} onChange={setUom} />
          </Box>

          <Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)',
                gap: '10px',
                mb: '6px',
              }}
            >
              <Typography sx={{ ...label, mb: 0 }}>Component</Typography>
              <Typography sx={{ ...label, mb: 0 }}>{fractionType}</Typography>
            </Box>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {components.map((c, i) => (
                <Box
                  key={c.name || i}
                  sx={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)',
                    gap: '10px',
                  }}
                >
                  <TextField value={c.name} disabled />
                  <TextField
                    type="number"
                    value={c.massFr}
                    onChange={(e) => setFraction(i, e.target.value)}
                    slotProps={{ htmlInput: { step: 'any' } }}
                  />
                </Box>
              ))}
            </Box>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)',
                gap: '10px',
                mt: '10px',
                pt: '10px',
                borderTop: `1px dashed ${C.rowLine}`,
                fontFamily: noto,
                fontSize: 13,
                fontWeight: 700,
                color: total > 1 + EPSILON ? C.error : C.body,
              }}
            >
              <span>Total</span>
              <span>{round6(total)}</span>
            </Box>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions sx={{ p: '16px 24px 20px', gap: '8px' }}>
        <Button type="button" variant="outlined" onClick={onClose}>
          Cancel
        </Button>
        <Button type="button" onClick={submit}>
          OK
        </Button>
      </DialogActions>
    </Dialog>
  );
};
