// App-wide custom dropdown — a labeled trigger button that opens a Popover list of options with
// a checkmark on the selected one. Not an MUI <Select> under the hood (by design — see the
// GHG Report design handoff this was ported from, 2026-09-30), so it can't be themed via
// MuiSelect's styleOverrides in muiTheme.js; import and use this component directly anywhere a
// dropdown should look like this.
//
// Usage:
//   <Dropdown label="Site" options={['All', 'Site A', 'Site B']} value={site} onChange={setSite} />
//
// Optional props:
//   maxHeight          caps the option list (default 240px); longer lists scroll inside it.
//   searchable         shows a filter box above the options (for long lists such as fuels).
//   isOptionDisabled   (option) => boolean — those options are greyed out and cannot be picked.
//   disabledHint       tooltip text on a disabled option (e.g. "You don't have access").
//   disabled           the whole control is inert.
import { useState } from 'react';
import Box from '@mui/material/Box';
import ButtonBase from '@mui/material/ButtonBase';
import InputBase from '@mui/material/InputBase';
import Popover from '@mui/material/Popover';
import { CheckIcon, SearchIcon } from '@/components/icons';
import { componentTokens } from '@/theme';
import { FieldTrigger } from '../FieldTrigger/FieldTrigger';

const t = componentTokens;

const Dropdown = ({
  label,
  options,
  value,
  onChange,
  width = 200,
  compact = false,
  maxHeight = 240,
  searchable = false,
  isOptionDisabled,
  disabledHint,
  disabled = false,
}) => {
  const [anchor, setAnchor] = useState(null);
  const [query, setQuery] = useState('');

  const close = () => {
    setAnchor(null);
    setQuery('');
  };

  const needle = query.trim().toLowerCase();
  const shown = needle ? options.filter((o) => String(o).toLowerCase().includes(needle)) : options;

  return (
    <>
      <FieldTrigger
        label={label}
        width={width}
        compact={compact}
        open={!!anchor}
        onClick={(e) => !disabled && setAnchor(e.currentTarget)}
      >
        <Box
          component="span"
          sx={{
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            opacity: disabled ? 0.55 : 1,
          }}
        >
          {value}
        </Box>
      </FieldTrigger>
      <Popover
        open={!!anchor}
        anchorEl={anchor}
        onClose={close}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
        slotProps={{
          paper: {
            sx: {
              mt: '6px',
              width: anchor?.offsetWidth,
              minWidth: 140,
              maxHeight,
              display: 'flex',
              flexDirection: 'column',
              p: '5px',
              borderRadius: '10px',
              border: `1px solid ${t.border.menu}`,
              boxShadow: '0 4px 16px rgba(102,102,102,0.08)',
            },
          },
        }}
      >
        {searchable && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              px: '9px',
              height: 30,
              mb: '4px',
              flexShrink: 0,
              border: `1px solid ${t.border.control}`,
              borderRadius: '7px',
              color: t.text.faint,
            }}
          >
            <SearchIcon size={13} />
            <InputBase
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              sx={{
                flex: 1,
                fontFamily: t.font.body,
                fontSize: 12,
                color: t.text.body,
                '& input': { p: 0 },
              }}
            />
          </Box>
        )}
        <Box
          sx={{
            overflowY: 'auto',
            scrollbarWidth: 'thin',
            scrollbarColor: `${t.neutral[200]} transparent`,
          }}
        >
          {shown.length === 0 && (
            <Box
              sx={{
                px: '11px',
                py: '8px',
                fontFamily: t.font.body,
                fontSize: 12,
                color: t.text.faint,
              }}
            >
              No results
            </Box>
          )}
          {shown.map((opt) => {
            const on = opt === value;
            const off = !!isOptionDisabled?.(opt);
            return (
              <ButtonBase
                key={opt}
                disabled={off}
                title={off ? disabledHint : undefined}
                onClick={() => {
                  onChange(opt);
                  close();
                }}
                sx={{
                  width: '100%',
                  justifyContent: 'space-between',
                  textAlign: 'left',
                  borderRadius: '7px',
                  px: '11px',
                  py: '8px',
                  fontFamily: t.font.body,
                  fontSize: 12,
                  fontWeight: on ? 700 : 500,
                  color: on ? t.brand.orangeText : t.text.muted,
                  bgcolor: on ? t.tint.orange : 'transparent',
                  '&:hover': { bgcolor: t.tint.orangeHover, color: t.brand.orangeText },
                  '&.Mui-disabled': {
                    color: t.text.disabled,
                    bgcolor: 'transparent',
                    cursor: 'not-allowed',
                    pointerEvents: 'auto',
                  },
                }}
              >
                {opt}
                {on && <CheckIcon size={13} />}
              </ButtonBase>
            );
          })}
        </Box>
      </Popover>
    </>
  );
};

export { Dropdown };
