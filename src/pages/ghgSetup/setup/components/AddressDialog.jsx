import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { MapPinIcon } from '@/components/icons';
import { dm, noto } from '@/pages/dashboard/emission/emissionTheme';
import { componentTokens } from '@/theme';
import { addressDialogSchema } from '../setupForm';

const t = componentTokens;

// [name, label, grid span of 2] — City and Zip Code share a row, the rest are full width.
const FIELDS = [
  ['addressLine1', 'Address Line 1', 2],
  ['addressLine2', 'Address Line 2', 2],
  ['city', 'City', 1],
  ['zipCode', 'Zip Code', 1],
  ['country', 'Country', 2],
];

/**
 * "Enter address" dialog — port of the in-page modal in Angular's OrganizationFormComponent. All
 * five parts are required (as in that modal); OK validates and hands the parts back, Cancel
 * discards the edits. (Angular's Cancel only hides the modal and keeps the typed values, which
 * the next Confirm then saves — analysis B.5; here Cancel really cancels.)
 */
export const AddressDialog = ({ open, address, onSave, onClose }) => {
  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(addressDialogSchema),
    defaultValues: address,
    mode: 'onChange',
  });

  // Re-seed from the committed address every time the dialog opens.
  useEffect(() => {
    if (open) {
      reset(address);
    }
  }, [open, address, reset]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <Box component="form" noValidate onSubmit={handleSubmit(onSave)}>
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-start', // theme default is space-between
            gap: '11px',
            p: '18px 24px 14px',
            borderBottom: `1px solid ${t.border.divider}`,
          }}
        >
          <Box
            sx={{
              width: 34,
              height: 34,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
              bgcolor: t.chrome.iconTileBg,
              border: `1px solid ${t.tint.orangeBorder}`,
              borderRadius: '10px',
              color: t.brand.orangeDeep,
            }}
          >
            <MapPinIcon size={17} />
          </Box>
          <Box>
            <Typography
              component="span"
              sx={{
                display: 'block',
                fontFamily: dm,
                fontSize: 16,
                fontWeight: 800,
                color: t.text.heading,
                lineHeight: 1.2,
              }}
            >
              Enter Address
            </Typography>
            <Typography
              component="span"
              sx={{ display: 'block', fontFamily: noto, fontSize: 11.5, color: t.text.label }}
            >
              Registered address of the organisation
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ p: '18px 24px 6px !important' }}>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
              gap: '14px 12px',
            }}
          >
            {FIELDS.map(([name, label, span]) => (
              <Box key={name} sx={{ gridColumn: span === 2 ? '1 / -1' : 'auto', minWidth: 0 }}>
                <Controller
                  control={control}
                  name={name}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label={label}
                      error={!!errors[name]}
                      helperText={errors[name] ? 'Field is required.' : undefined}
                    />
                  )}
                />
              </Box>
            ))}
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: '16px 24px 20px', gap: '8px' }}>
          <Button type="button" variant="outlined" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">OK</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};
