import Typography from '@mui/material/Typography';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import { StepCard } from './StepCard';
import { Banner } from './Banner';
import { EQUIPMENT_PLACEHOLDER, ASSET_PLACEHOLDER } from '../hooks/useBenchmarkingWizard';

/**
 * Step 1 — Select Equipment (PROJECT_DOCUMENTATION.md §4 Step 1).
 */
export const EquipmentStep = ({
  equipmentOptions,
  equipmentName,
  equipmentId,
  equipmentError,
  onSelect,
}) => {
  const options = [EQUIPMENT_PLACEHOLDER, ...equipmentOptions.map((o) => o.name)];

  return (
    <StepCard step={1} title="Select Equipment">
      <Dropdown
        label="Equipment Type"
        options={options}
        value={equipmentName ?? EQUIPMENT_PLACEHOLDER}
        onChange={onSelect}
        width={200}
        searchable
      />
      <Dropdown
        label="Asset"
        options={options}
        value={equipmentName ?? ASSET_PLACEHOLDER}
        onChange={onSelect}
        width={200}
        searchable
      />
      {!equipmentName && (
        <Typography sx={{ fontFamily: noto, fontSize: 12, color: C.subtle }}>
          Select an equipment to enable the KPI and tag selection steps.
        </Typography>
      )}
      {equipmentError && <Banner variant="error">{equipmentError}</Banner>}
      {/* {equipmentName && !equipmentError && (
        <Typography sx={{ fontFamily: noto, fontSize: 11.5, color: C.subtle }}>
          Equip_id: <b>{equipmentId}</b>
        </Typography>
      )} */}
    </StepCard>
  );
};
