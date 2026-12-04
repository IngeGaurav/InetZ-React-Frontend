import Typography from '@mui/material/Typography';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import { StepCard } from './StepCard';
import { Banner } from './Banner';
import { TAG_PLACEHOLDER } from '../hooks/useBenchmarkingWizard';

const label = (t) =>
  `${t.tagName} — ${t.description ?? 'No description'} [${t.uom ?? 'UOM not specified'}]`;

// Dropdown's own search box filters this full `options` list, so search reaches every active
// tag; with nothing typed, `maxHeight` just keeps the closed-state footprint to ~10 rows.
const VISIBLE_ROWS = 10;

/**
 * Step 3 — Select Load Tag (PROJECT_DOCUMENTATION.md §4 Step 3), single selection from the
 * equipment's active tags via a searchable Dropdown (TagName or Description match).
 */
export const LoadTagStep = ({ locked, activeTagsEmpty, activeTags, loadTag, onSelect }) => {
  const options = [TAG_PLACEHOLDER, ...activeTags.map(label)];
  return (
    <StepCard
      step={3}
      title="Select Load Tag"
      subtitle="Primary input tag for the model"
      locked={locked}
    >
      {activeTagsEmpty ? (
        <Banner variant="warning">
          No eligible tags were found for this equipment in Tag_details.
        </Banner>
      ) : (
        <Dropdown
          label="Load Tag"
          options={options}
          value={loadTag ? label(loadTag) : TAG_PLACEHOLDER}
          onChange={(picked) => {
            const match = activeTags.find((t) => label(t) === picked);
            if (match) {
              onSelect(match);
            }
          }}
          width={280}
          maxHeight={VISIBLE_ROWS * 34}
          searchable
        />
      )}
      {loadTag && (
        <Typography sx={{ fontFamily: noto, fontSize: 11.5, color: C.subtle }}>
          Selected: <b>{loadTag.tagName}</b>
        </Typography>
      )}
    </StepCard>
  );
};
