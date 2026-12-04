import Autocomplete from '@mui/material/Autocomplete';
import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import { StepCard } from './StepCard';
import { Banner } from './Banner';

const CHIP_LABEL_MAX_LENGTH = 30;

const label = (t) =>
  `${t.tagName} — ${t.description ?? 'No description'} [${t.uom ?? 'UOM not specified'}]`;
const fullChipText = (t) => t.description ?? 'No description';
const chipLabel = (t) => {
  const text = fullChipText(t);
  return text.length > CHIP_LABEL_MAX_LENGTH
    ? `${text.slice(0, CHIP_LABEL_MAX_LENGTH - 1)}…`
    : text;
};

/**
 * Step 4 — Select Additional Important Tags (PROJECT_DOCUMENTATION.md §4 Step 4). Optional,
 * multi-select via a single searchable chips Autocomplete: typing filters the equipment's active
 * tags (minus the Load Tag), picking one adds its chip, and each chip's own "x" removes it —
 * Autocomplete always calls back with the full resulting selection.
 */
export const AdditionalTagsStep = ({ locked, activeTagsEmpty, pool, selected, onChange }) => {
  const selectedList = Object.values(selected);

  return (
    <StepCard step={4} title="Select Additional Important Tags" subtitle="Optional" locked={locked}>
      {activeTagsEmpty ? (
        <Banner variant="warning">
          No eligible tags were found for this equipment in Tag_details.
        </Banner>
      ) : (
        <Autocomplete
          multiple
          filterSelectedOptions
          options={pool}
          value={selectedList}
          getOptionLabel={label}
          isOptionEqualToValue={(a, b) => a.tagName === b.tagName}
          onChange={(_event, newValue) => onChange(newValue)}
          renderValue={(value, getItemProps) =>
            value.map((option, index) => {
              const { key, ...itemProps } = getItemProps({ index });
              return (
                <Tooltip key={key} title={fullChipText(option)}>
                  <Chip
                    label={chipLabel(option)}
                    size="small"
                    variant="filled"
                    color="primary"
                    {...itemProps}
                  />
                </Tooltip>
              );
            })
          }
          renderInput={(params) => (
            <TextField
              {...params}
              label="Additional Tags"
              placeholder="Search by tag name or description"
            />
          )}
          noOptionsText="No tags match this search."
        />
      )}
      {selectedList.length === 0 && (
        <Typography sx={{ fontFamily: noto, fontSize: 12, color: C.subtle }}>
          No additional tags selected. This step is optional; you can continue.
        </Typography>
      )}
    </StepCard>
  );
};
