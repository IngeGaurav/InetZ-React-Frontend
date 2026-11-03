import Box from '@mui/material/Box';
import { InfoTip } from '@/components/common/InfoTip/InfoTip';
import { C, noto } from '@/pages/dashboard/emission/emissionTheme';
import { InputCell, TextView } from '@/pages/ghgSetup/scopeOne/components/cells';
import {
  FACTORS,
  FACTOR_LABEL,
  TIPS,
  fuelText,
  formatFactor,
  rowKey,
  tagText,
  upperFirst,
} from '../customizeData';

const th = {
  position: 'sticky',
  top: 0,
  zIndex: 2,
  bgcolor: C.headBg,
  color: C.subtle,
  fontFamily: noto,
  fontSize: 10.5,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
  p: '10px 14px',
  borderTop: `1px solid ${C.divider}`,
  borderBottom: `1px solid ${C.divider}`,
  whiteSpace: 'nowrap',
  textAlign: 'left',
};
const td = {
  fontFamily: noto,
  fontSize: 12.5,
  color: C.body,
  p: '7px 14px',
  borderBottom: `1px solid ${C.rowLine}`,
  verticalAlign: 'middle',
};

// [key, header, tip, min width, align, view(row)] — Angular's 14 columns, one title per column
// (its "Default Factor" / "Custom Factors" group headers become "Default CO2" … "Custom CO2e",
// with the group's help text on the first of each four).
const infoColumns = [
  ['tag', 'ID/Tag', TIPS.tag, 160, 'left', (r) => <TextView value={tagText(r)} />],
  [
    'description',
    'Description',
    TIPS.description,
    220,
    'left',
    (r) => <TextView value={r.description} />,
  ],
  ['site', 'Site', TIPS.site, 130, 'center', (r) => r.site],
  ['plant', 'Plant', TIPS.plant, 140, 'center', (r) => r.plant],
  ['fuel', 'Fuel', TIPS.fuel, 150, 'center', (r) => fuelText(r.fuel)],
  ['type', 'Type', TIPS.type, 130, 'center', (r) => upperFirst(r.type)],
];

const Head = ({ children, tip, align = 'left', minWidth }) => (
  <Box component="th" sx={{ ...th, textAlign: align, minWidth }}>
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
      }}
    >
      {children}
      {tip && <InfoTip title={String(children)} text={tip} />}
    </Box>
  </Box>
);

/**
 * The Customize table (Angular's 14-column p-table): read-only emission-source columns, the default
 * factors from the selected emission-factor database, and four editable "custom factor" columns.
 * Fills its container: the header stays pinned while the rows scroll, and `width` (the container's
 * width) keeps the empty message centred in what is visible.
 */
export const CustomizeTable = ({ rows, getCustom, setCustom, width }) => (
  <Box
    component="table"
    sx={{ width: '100%', minWidth: 1700, borderCollapse: 'separate', borderSpacing: 0 }}
  >
    <thead>
      <tr>
        {infoColumns.map(([key, header, tip, minWidth, align]) => (
          <Head key={key} tip={tip} align={align} minWidth={minWidth}>
            {header}
          </Head>
        ))}
        {FACTORS.map((f, i) => (
          <Head
            key={`d-${f}`}
            tip={i === 0 ? TIPS.defaults : undefined}
            align="center"
            minWidth={120}
          >
            {`Default ${FACTOR_LABEL[f]}`}
          </Head>
        ))}
        {FACTORS.map((f, i) => (
          <Head
            key={`c-${f}`}
            tip={i === 0 ? TIPS.custom : undefined}
            align="center"
            minWidth={140}
          >
            {`Custom ${FACTOR_LABEL[f]}`}
          </Head>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.length === 0 && (
        <tr>
          <Box component="td" colSpan={14} sx={{ ...td, p: 0 }}>
            <Box
              sx={{
                position: 'sticky',
                left: 0,
                width: width || '100%',
                py: '28px',
                textAlign: 'center',
                color: C.faint,
              }}
            >
              No data available
            </Box>
          </Box>
        </tr>
      )}
      {rows.map((row) => (
        <Box
          component="tr"
          key={rowKey(row)}
          sx={{
            '&:hover > td': { bgcolor: C.rowHover },
            '&:last-of-type > td': { borderBottom: 'none' },
          }}
        >
          {infoColumns.map(([key, , , , align, view]) => (
            <Box component="td" key={key} sx={{ ...td, textAlign: align }}>
              {view(row)}
            </Box>
          ))}
          {FACTORS.map((f) => (
            <Box component="td" key={`d-${f}`} sx={{ ...td, textAlign: 'center' }}>
              {formatFactor(row[f])}
            </Box>
          ))}
          {FACTORS.map((f) => (
            <Box component="td" key={`c-${f}`} sx={{ ...td, textAlign: 'center' }}>
              <InputCell
                type="number"
                value={getCustom(row, f) ?? ''}
                onChange={(v) => setCustom(row, f, v)}
                width={110}
              />
            </Box>
          ))}
        </Box>
      ))}
    </tbody>
  </Box>
);
