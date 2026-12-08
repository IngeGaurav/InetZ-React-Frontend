import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Dropdown } from '@/components/common/Dropdown/Dropdown';
import { noto, C } from '@/pages/dashboard/emission/emissionTheme';
import { StepCard } from './StepCard';
import { Banner } from './Banner';
import { EQUIPMENT_PLACEHOLDER, ASSET_PLACEHOLDER } from '../hooks/useBenchmarkingWizard';

/**
 * Step 1 — Select Equipment + Asset (PROJECT_DOCUMENTATION.md §4 Step 1, extended per the
 * 2026-12-04 workbook revision). Asset is scoped to the chosen equipment (Asset.Equip_type) and
 * is itself required before Load Tag / Additional Tags become available, since those now filter
 * Tag_details by Asset_id.
 */
export const EquipmentStep = ({
  equipmentOptions,
  equipmentName,
  equipmentError,
  onSelectEquipment,
  assetOptions,
  assetName,
  assetError,
  assetIsEmpty,
  onSelectAsset,
}) => {
  const equipmentChoices = [EQUIPMENT_PLACEHOLDER, ...equipmentOptions.map((o) => o.name)];
  const assetChoices = [ASSET_PLACEHOLDER, ...assetOptions.map((o) => o.name)];

  return (
    <StepCard step={1} title="Select Equipment">
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
        <Dropdown
          label="Asset Type"
          options={equipmentChoices}
          value={equipmentName ?? EQUIPMENT_PLACEHOLDER}
          onChange={onSelectEquipment}
          width={200}
          searchable
        />
        <Dropdown
          label="Asset"
          options={assetChoices}
          value={assetName ?? ASSET_PLACEHOLDER}
          onChange={onSelectAsset}
          width={200}
          searchable
          disabled={!equipmentName}
        />
      </Box>
      {!equipmentName && (
        <Typography sx={{ fontFamily: noto, fontSize: 12, color: C.subtle }}>
          Select an equipment to enable the Asset, KPI and tag selection steps.
        </Typography>
      )}
      {equipmentError && <Banner variant="error">{equipmentError}</Banner>}
      {assetError && <Banner variant="error">{assetError}</Banner>}
      {equipmentName && !equipmentError && assetIsEmpty && (
        <Banner variant="warning">
          No assets were found for this equipment in the Asset sheet.
        </Banner>
      )}
    </StepCard>
  );
};
