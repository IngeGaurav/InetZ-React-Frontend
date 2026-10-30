import { useMemo } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { EyeIcon } from '@/components/icons';
import { C, noto } from '@/pages/dashboard/emission/emissionTheme';
import { componentTokens } from '@/theme';
import { sameId } from './cellUtils';

const t = componentTokens;

// Every editing control in a row is 36px tall (the themed TextField / non-compact Dropdown height),
// including the multiline description, which grows only when its text wraps.
export const CONTROL_HEIGHT = 36;
const compactInput = {
  '& .MuiOutlinedInput-root': { fontSize: 12 },
  '& .MuiOutlinedInput-root.MuiInputBase-multiline': { p: 0 },
  '& .MuiOutlinedInput-input': { py: '9px', lineHeight: '18px' },
};

/** Text / number input for an editing row. `onEnter` mirrors Angular's Enter-to-save. */
export const InputCell = ({ value, onChange, type = 'text', placeholder, multiline, width }) => (
  <TextField
    value={value ?? ''}
    type={type}
    placeholder={placeholder}
    multiline={multiline}
    minRows={1}
    maxRows={4}
    onChange={(e) => onChange(e.target.value)}
    sx={{
      ...compactInput,
      width,
      minWidth: 80,
      '& input[type=number]': { MozAppearance: 'textfield' },
      '& input::-webkit-inner-spin-button, & input::-webkit-outer-spin-button': {
        WebkitAppearance: 'none',
        margin: 0,
      },
    }}
  />
);

/**
 * Select over [{ id, name }] options, keyed by id. `onChange(id, option)`. `disabled` renders the
 * trigger inert (e.g. fuel-dependent lists that are not ready).
 */
export const SelectCell = ({
  options = [],
  value,
  onChange,
  placeholder = 'Select an option',
  searchable = false,
  disabled = false,
  width = '100%',
}) => {
  const names = useMemo(() => options.map((o) => o.name), [options]);
  const current = options.find((o) => sameId(o.id, value));
  return (
    <Dropdown
      options={names}
      value={current?.name ?? placeholder}
      onChange={(name) => {
        const opt = options.find((o) => o.name === name);
        if (opt) {
          onChange(opt.id, opt);
        }
      }}
      width={width}
      searchable={searchable || options.length > 8}
      disabled={disabled}
    />
  );
};

/** Read-only text with the full value in a tooltip (Angular's matTooltip). */
export const TextView = ({ value, fallback = '' }) => {
  const text = value === null || value === undefined || value === '' ? fallback : String(value);
  return (
    <Tooltip title={text} placement="top-start">
      <Box
        component="span"
        sx={{
          display: 'block',
          maxWidth: 260,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </Box>
    </Tooltip>
  );
};

/**
 * A field that opens a dialog when clicked (tag / composition) — looks like an input, shows the
 * friendly text rather than the raw JSON Angular puts in the box.
 */
export const DialogField = ({ text, placeholder, onClick, adornment }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
    <ButtonBase
      onClick={onClick}
      sx={{
        flex: 1,
        minWidth: 110,
        height: CONTROL_HEIGHT,
        px: '12px',
        justifyContent: 'flex-start',
        textAlign: 'left',
        bgcolor: t.surface.card,
        border: `1px solid ${t.border.control}`,
        borderRadius: '8px',
        fontFamily: noto,
        fontSize: 12,
        color: text ? C.body : C.faint,
        overflow: 'hidden',
        '&:hover': { borderColor: t.border.controlHover },
        '&:focus-visible': { borderColor: t.brand.orange, boxShadow: t.shadow.focusInput },
      }}
    >
      <Box
        component="span"
        sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
      >
        {text || placeholder}
      </Box>
    </ButtonBase>
    {adornment}
  </Box>
);

/** The little "view / edit custom definition" eye next to a custom fuel / equipment. */
export const EyeButton = ({ onClick, title = 'View details' }) => (
  <ButtonBase
    title={title}
    aria-label={title}
    onClick={onClick}
    sx={{ color: C.orangeDeep, borderRadius: '6px', p: '3px', '&:hover': { color: C.copper } }}
  >
    <EyeIcon size={15} />
  </ButtonBase>
);
