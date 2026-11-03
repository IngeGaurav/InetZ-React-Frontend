import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { toast } from 'sonner';
import { CopyIcon, PlusIcon, TagIcon, TrashIcon } from '@/components/icons';
import { C, noto } from '@/pages/dashboard/emission/emissionTheme';
import { emissionsService } from '@/services/emissionsService';
import { queryKeys } from '@/constants/queryKeys';
import { componentTokens } from '@/theme';
import { DialogHeader } from '@/components/common/DialogHeader/DialogHeader';
import { SelectCell } from './cells';
import { parseTags } from '../scopeOneData';

const t = componentTokens;

const label = { fontFamily: noto, fontSize: 11, fontWeight: 600, color: t.text.label, mb: '6px' };

// Same characters Angular's keypress filter lets through (applied on change, so paste is covered).
const EXPRESSION_CHARS = /[^A-Za-z0-9+\-*/()._]/g;

const copyText = async (text) => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      document.body.appendChild(area);
      area.focus();
      area.select();
      document.execCommand('copy');
      document.body.removeChild(area);
    }
    toast.success('Tag copied');
  } catch {
    toast.error('Could not copy the tag.');
  }
};

const IconBtn = ({ title, onClick, children }) => (
  <ButtonBase
    title={title}
    aria-label={title}
    onClick={onClick}
    sx={{
      width: 30,
      height: 30,
      borderRadius: '8px',
      color: C.orangeDeep,
      '&:hover': { bgcolor: t.tint.orangeHover },
    }}
  >
    {children}
  </ButtonBase>
);

/**
 * "Enter Tag Name" dialog — port of Angular's TagModalComponent (Scope 1 usage, no steam/enthalpy
 * block): one or more historian tags picked from `general/masterTags`, plus an optional
 * "Unit Operation on tag" expression (e.g. `1+2`) that combines them. Mount it only while open
 * (it seeds its state from the row when mounted). `onSubmit({ tags, expression })`.
 * `showEnthalpy` (Scope 2 steam) adds Angular's helper block: steam temperature + pressure ->
 * `general/calculateEnthalpy` -> enthalpy in kcal/kg, ready to copy into the expression.
 */
export const TagDialog = ({ tag, expression, showEnthalpy = false, onClose, onSubmit }) => {
  const [tags, setTags] = useState(() => {
    const parsed = parseTags(tag);
    return parsed.length ? parsed : [{ name: '', uom: '' }];
  });
  const [expr, setExpr] = useState(expression ?? '');
  const [error, setError] = useState('');
  const [temperature, setTemperature] = useState('');
  const [pressure, setPressure] = useState('');
  const [enthalpy, setEnthalpy] = useState(null);

  const enthalpyMutation = useMutation({
    mutationFn: () => emissionsService.calculateEnthalpy(temperature, pressure),
    onSuccess: (value) => setEnthalpy(Number(value)),
    onError: () => toast.error('Could not calculate the enthalpy.'),
  });

  const tagsQ = useQuery({
    queryKey: queryKeys.ghgSetup.masterTags(),
    queryFn: emissionsService.getMasterTags,
    staleTime: 5 * 60 * 1000,
  });
  // Options keyed by name (the tag's name is what is stored).
  const options = (tagsQ.data ?? []).map((x) => ({ id: x.name, name: x.name }));

  const setName = (i, name) =>
    setTags((prev) => prev.map((x, j) => (j === i ? { ...x, name } : x)));
  // Angular's trash icon always removes the LAST tag whichever row it is on; here it removes its
  // own row (and never the only one, which is cleared instead).
  const remove = (i) =>
    setTags((prev) =>
      prev.length === 1 ? [{ name: '', uom: '' }] : prev.filter((_, j) => j !== i)
    );

  const submit = () => {
    if (tags.some((x) => !x.name)) {
      setError('Select a tag in every row.');
      return;
    }
    onSubmit({ tags, expression: expr });
  };

  return (
    <Dialog open onClose={onClose} maxWidth="xs" fullWidth>
      <DialogHeader
        icon={<TagIcon size={17} />}
        title="Enter Tag Name"
        subtitle={
          showEnthalpy
            ? 'Enter single or multiple tags along with steam condition'
            : 'Enter single or multiple tags'
        }
      />
      <DialogContent sx={{ p: '18px 24px 6px !important' }}>
        {showEnthalpy && (
          <Box
            sx={{
              mb: '16px',
              p: '12px 14px',
              bgcolor: t.surface.sunken,
              border: `1px solid ${t.border.divider}`,
              borderRadius: '10px',
            }}
          >
            <Typography sx={label}>Enter steam condition</Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <TextField
                type="number"
                label="Steam Temperature: °C"
                value={temperature}
                placeholder="Enter Steam Temperature"
                onChange={(e) => setTemperature(e.target.value)}
              />
              <TextField
                type="number"
                label="Steam Pressure: kg/cm2g"
                value={pressure}
                placeholder="Enter Steam Pressure"
                onChange={(e) => setPressure(e.target.value)}
              />
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', mt: '10px' }}>
              <Button
                type="button"
                size="small"
                variant="outlined"
                disabled={temperature === '' || pressure === '' || enthalpyMutation.isPending}
                onClick={() => enthalpyMutation.mutate()}
              >
                {enthalpyMutation.isPending ? 'Calculating…' : 'Calculate Enthalpy'}
              </Button>
              <Typography sx={{ fontFamily: noto, fontSize: 12.5, color: C.body }}>
                Enthalpy (kcal/kg): <b>{enthalpy === null ? '-' : enthalpy.toFixed(6)}</b>
              </Typography>
              {enthalpy !== null && (
                <IconBtn title="Copy enthalpy" onClick={() => copyText(enthalpy.toFixed(6))}>
                  <CopyIcon size={15} />
                </IconBtn>
              )}
            </Box>
          </Box>
        )}
        <Typography sx={label}>Tag Name</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {tags.map((x, i) => (
            // Rows have no stable id; index keys are fine because rows only append/remove here.
            <Box key={`tag-${i}`} sx={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <SelectCell
                  options={options}
                  value={x.name}
                  onChange={(name) => {
                    setName(i, name);
                    setError('');
                  }}
                  placeholder="Select an option"
                  searchable
                />
              </Box>
              <IconBtn title="Copy tag" onClick={() => x.name && copyText(x.name)}>
                <CopyIcon size={15} />
              </IconBtn>
              <IconBtn title="Remove tag" onClick={() => remove(i)}>
                <TrashIcon size={15} />
              </IconBtn>
            </Box>
          ))}
        </Box>
        {error && (
          <Typography sx={{ fontFamily: noto, fontSize: 11.5, color: C.error, mt: '6px' }}>
            {error}
          </Typography>
        )}
        <Button
          variant="text"
          size="small"
          startIcon={<PlusIcon size={13} />}
          onClick={() => setTags((prev) => [...prev, { name: '', uom: '' }])}
          sx={{ mt: '8px' }}
        >
          Add tag
        </Button>

        <Typography sx={{ ...label, mt: '14px' }}>Unit Operation on tag</Typography>
        <TextField
          value={expr}
          onChange={(e) => setExpr(e.target.value.replace(EXPRESSION_CHARS, ''))}
          placeholder="Enter Expression E.g. 1+2"
        />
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
